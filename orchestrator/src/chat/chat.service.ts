import { Injectable } from '@nestjs/common';
import { AskDto } from './dto/ask.dto';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Chat } from '../chat/entities/chat.entity';
import { ToolsService } from '../tools/tools.service';
import { LlmService } from '../llm/llm.service';
import { SessionService } from '../session/session.service';


@Injectable()
export class ChatService {

  constructor(
    @InjectRepository(Chat)
    private readonly chatRepository: Repository<Chat>,
    private readonly tools: ToolsService,
    private readonly session: SessionService,
    private readonly llm: LlmService,
  ) {}


  async printAndSendFeedback(
    content: string,
    type: "message" | "log" | "processing" | "metadata"
  ){
    if(type === "message") {
      await this.session.addMessage({
        role: 'assistant',
        content: content
      });
      this.session.client.emit('agent_response', {
        content: content,
        role: "assistant",
        type: "message",
        current_chat: this.session.chat
      });
    } else if (type === "processing") {
      this.session.client.emit('agent_status', {
          role: 'assistant',
          content: JSON.stringify({
            type: 'step',
            step: `${this.session.step}: ${content}...`
          }),
          step: `${this.session.step}: ${content}...`
      });
      this.session.addStep(content);
    } else if (type === "metadata") {
      await this.session.addMessage({
        role: 'assistant',
        content: content
      });
    } else if (type === "log") {
      console.log(content);
    }
  }
  
  async handleMessage(body: AskDto) {
    const { prompt, chat_id } = body;
    await this.session.retrieveSession(chat_id, prompt);
    const response = await this.llm.process();
    console.log("AI Response:", response);
    let parsedResponse: any;
    try {
      parsedResponse = JSON.parse(response || '{}');
    } catch (error) {
      this.printAndSendFeedback(response || '', "message");
      await this.session.cleanSession();
      return;
    }
    // TODO: Manage the appontment confirmation
    if (!parsedResponse?.type){
      await this.session.cleanSession();
      throw Error('Error with AI Communication.');
    }
    if (parsedResponse?.type === 'message'){
      this.printAndSendFeedback(parsedResponse.message, "message");
      await this.session.cleanSession();
      return;
    }
    if (parsedResponse?.type === 'tool_call'){
      await this.handleTool(parsedResponse);
      await this.session.cleanSession();
      return;
    }
    await this.session.cleanSession();
    return;
  }

  async handleTool(tool_call: any){
      if(tool_call?.tool?.name === 'determineProblemDetails') {
        await this.handleServiceSelection(tool_call?.tool?.arguments?.problemDescription, tool_call?.tool?.arguments?.user_language);
      } else if (tool_call?.tool?.name === 'validateAddress'){
        await this.handleInformationValidation(
          tool_call?.tool?.arguments?.address,
          tool_call?.tool?.arguments?.full_name,
          tool_call?.tool?.arguments?.phone_number,
          tool_call?.tool?.arguments?.email,
          tool_call?.tool?.arguments?.service_order_id
        );
      } else if (tool_call?.tool?.name === 'confirmAppointment'){
        await this.handleAppointmentConfirmation(tool_call?.tool?.arguments?.service_order_id)
      } else {
        await this.session.cleanSession();
        throw Error('Error with AI Communication.');
      }
  }

  async handleInformationValidation(address: string, full_name: string, phone_number: string, email: string, service_order_id: string){
    this.printAndSendFeedback("Validating Address", "processing");
    const travelData = await this.tools.executeTool('validateAddress', {
      address
    });
    let travel_time = 0;
    if(travelData.duration_minutes){
      // TODO: Consider the travel time
      travel_time = travelData.duration_minutes
    }
    this.printAndSendFeedback("Address found", "processing");
    const selectedService = await this.tools.executeTool('getServiceOrder', {
      service_order_id
    });
    this.printAndSendFeedback("Finding available employees", "processing");
    const qualifiedEmployees = await this.tools.executeTool('qualifiedEmployees', {
      minimum_skill_level: selectedService.skill_level
    });
    if (qualifiedEmployees.length <= 0){
      this.printAndSendFeedback("No employees found", "processing");
      this.printAndSendFeedback("Sorry, but unfortunately we don't have employees to solve this problem.", "message");
      return;
    }
    this.printAndSendFeedback("Some employees were found", "processing");
    this.printAndSendFeedback(`${qualifiedEmployees.length} employees found`, "log");
    this.printAndSendFeedback(`${selectedService.service_name} services selected with ${selectedService.days_gap} days gap`, "log");
    const now = new Date();
    const day = new Date(now);
    const dayOfWeek = day.getDay();
    this.printAndSendFeedback("Day of week:" + `${dayOfWeek}`, "log");
    const weekendGap = dayOfWeek === 5 ? 3 : dayOfWeek === 6 ? 2 : dayOfWeek === 0 ? 1 : 0;
    this.printAndSendFeedback("Efective day gap:" + `${selectedService.days_gap + weekendGap}`, "log");
    let appointment: any = {};
    let additional_employee: any = {};
    this.printAndSendFeedback("Reading their availability", "processing");
    for (const [index, employee] of qualifiedEmployees.entries()) {
      const { calendar } = await this.tools.executeTool('readCalendar', {
        email: `${employee.name_abr.toLowerCase()}@hwt-demo.ch`,
        days_after: selectedService.days_gap + weekendGap
      });
      const available = this.findAvailableSlot({
        daysLimit: selectedService.days_gap + weekendGap,
        durationMinutes:  selectedService.time_effort * 60,
        events: calendar
      });
      if (!available){
        this.printAndSendFeedback(`${employee.name_abr.toLowerCase()}@hwt-demo.ch not available`, "log")
        continue;
      }
      this.printAndSendFeedback("One employee available found", "processing");
      this.printAndSendFeedback(`${employee.name_abr.toLowerCase()}@hwt-demo.ch is available on ${available}`, "log");
      if(employee.skill_level < 7 || selectedService.people_needed > 1){
        // Must go with someone else
        let filtered_employees:any  = [];
        if (employee.skill_level < 7){
          // Means that is a junior, so they have to be with a senior (only the remaining)
          filtered_employees = qualifiedEmployees.slice(index + 1);
        } else {
          // Means that is a senior, so they have to look for a junior
          filtered_employees = await this.tools.executeTool('juniorEmployees', {
            exclude_id: employee.id
          });
        }

        for (const filtered_employee of filtered_employees){
          const { calendar: filtered_employee_calendar } = await this.tools.executeTool('readCalendar', {
            email: `${filtered_employee.name_abr.toLowerCase()}@hwt-demo.ch`,
            days_after: selectedService.days_gap + weekendGap
          });
          // Check if is posible in the specific time of the tentative appointment
          if(this.isSlotAvailable({ 
            desiredStart: available,
            durationMinutes:  selectedService.time_effort * 60,
            events: filtered_employee_calendar
          })){
            this.printAndSendFeedback(`${filtered_employee.name_abr.toLowerCase()}@hwt-demo.ch is also available on ${available}`, "log");
            additional_employee = filtered_employee;
            break;
          } else {
            continue;
          }

        }
      }
      // Can schedule the appointment
      const endDate = new Date(available.getTime() + selectedService.time_effort * 60 * 60 * 1000);
      appointment = {
        ...appointment,
        start_date: available,
        end_date: endDate,
        employees: [employee, additional_employee],
        service: selectedService,
        problem: {
          descrption: selectedService.problem_description
        }
      }
      this.printAndSendFeedback("Defining appointment option details", "processing");
      await this.tools.executeTool('updateServiceOrder', {
        service_order_id: service_order_id,
        staff_id: employee.id,
        additional_staff_id: additional_employee.id,
        start_date: available,
        end_date: endDate,
        customer_full_name: full_name,
        customer_address: address,
        customer_phone_number: phone_number,
        customer_email: email
      });
      const formattedDate = available.toLocaleString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
      });
      this.printAndSendFeedback(JSON.stringify({
        type: 'message_with_option',
        option: {
          service: selectedService.service_name,
          employees_name: employee.name_abr,
          date: formattedDate,
        },
        message: `There is the option that one of our employees assists you on ${formattedDate}. Does it fit with you or do you want me to look for another option?`
      }), "message");
      await this.session.changeState("APPOINTMENT_PENDING");
      break;
    }
    if(!appointment || !appointment?.start_date){
      console.log("There are no employees available");
      this.printAndSendFeedback("Reject Request", "message");
      await this.session.cleanSession();
      return;
    }
    return await this.session.cleanSession();
  }

  async handleAppointmentConfirmation(service_order_id: string){
    this.printAndSendFeedback("Scheduling appointment", "processing");
    const selectedService = await this.tools.executeTool('getServiceOrder', {
      service_order_id
    });
    const { success } = await this.tools.executeTool('createEvent', {
      email: `${selectedService.staff_name.toLowerCase()}@hwt-demo.ch`,
      name: selectedService.customer_full_name,
      start: selectedService.start_date,
      stop: selectedService.end_date,
      allday: false,
      description: selectedService.problem_description,
      location: selectedService.customer_address,
    });
    if(selectedService.additional_staff_name){
      const { success: additional_success } = await this.tools.executeTool('createEvent', {
        email: `${selectedService.additional_staff_name.toLowerCase()}@hwt-demo.ch`,
        name: selectedService.customer_full_name,
        start: selectedService.start_date,
        stop: selectedService.end_date,
        allday: false,
        description: selectedService.problem_description,
        location: selectedService.customer_address,
      });
    }
    this.printAndSendFeedback("Generating PDF", "processing");
    const response = await this.tools.executeTool('generatePDF', {
        invoice_id: selectedService.id.toString().slice(0,8).toUpperCase(),
        customer_name: selectedService.customer_full_name,
        scheduled_date: selectedService.start_date,
        customer_address: selectedService.customer_address,
        customer_phone: selectedService.customer_phone_number,
        items: [
            {
                name: `${selectedService.staff_name} ${selectedService.additional_staff_name ? ' & ' + selectedService.additional_staff_name : ''}`,
                service: selectedService.service_name,
                description: selectedService.problem_description,
                unit_price: 120
            }   
        ]
    });
    await this.tools.executeTool('updateServiceOrder', {
        service_order_id: service_order_id,
        status: "CONFIRMED",
        pdf_url: response.pdfUrl
    });
    this.printAndSendFeedback("Sending Email", "processing");
    await this.tools.executeTool('sendEmail', {
        email: selectedService.customer_email,
        subject: `Service Appointment Confirmation - ${selectedService.service_name}`,
        customerName: selectedService.customer_full_name,
        serviceName: selectedService.service_name,
        start_date: selectedService.start_date,
        problem: selectedService.problem_description,
        location: selectedService.customer_address,
        pdf_url: response.pdfUrl
    });
    const formattedDate = new Date(selectedService.start_date).toLocaleString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
    this.printAndSendFeedback(JSON.stringify({
        type: 'message_with_confirmation',
        confirmation: {
          service: selectedService.service_name,
          employees_name: selectedService.staff_name + (selectedService.additional_staff_name ? ' & ' + selectedService.additional_staff_name : ''),
          date: formattedDate,
          pdf_url: response.pdfUrl
        },
        message: `Appointment Scheduled`
    }), "message");
    await this.session.changeState("APPOINTMENT_CONFIRMED");
  }

  async handleServiceSelection(problemDescription: string, user_language: string){
    const services = await this.tools.executeTool('getServices', {});
    this.printAndSendFeedback("Analizing the problem", "processing");
    const problemDetails = await this.tools.executeTool('determineProblemDetails', {
      user_language,
      problemDescription: problemDescription || '',
      availableServices: services.map((service: any) => ({
        service_name: service.service_name,
        service_description: service.service_description,
        category: service.category,
      }))
    });
    if(problemDetails.service === 'need_information'){
      this.printAndSendFeedback(problemDetails.message, "message");
      return;
    }
    if(problemDetails.service === 'unsupported'){
      console.log(problemDetails);
      this.printAndSendFeedback(problemDetails.message, "message");
      return;
    }
    this.printAndSendFeedback("Needed service detected", "processing");
    let [selectedService] = services.filter((service: any) => service.service_name === problemDetails.service_name)
    selectedService = {
        ...selectedService,
        people_needed: problemDetails.people_needed
    }
    const serviceOrder = await this.tools.executeTool('createServiceOrder', {
        service_offer_id: selectedService.id,
        staff_id: null,
        additional_staff_id: null,
        people_needed: selectedService.people_needed,
        problem_description: problemDetails.problem_descrption,
        start_date: null,
        end_date: null
    });
    this.printAndSendFeedback(JSON.stringify({
      type: "metadata",
      service_order_id: serviceOrder
    }), "metadata");
    await this.session.changeState("WAITING_FOR_CUSTOMER_INFO");
    const chat_id = this.session.chat.id;
    const last_step = this.session.step;
    this.printAndSendFeedback(JSON.stringify({
      type: "metadata",
      message: "I have to ask for more details"
    }), "metadata");
    await this.session.cleanSession();
    this.session.step = last_step;
    await this.handleMessage({
      prompt: '',
      chat_id
    });
    await this.session.cleanSession();
    return;
  }

  isSlotAvailable({
    desiredStart,
    durationMinutes,
    events
  }: {
    desiredStart: Date | string;
    durationMinutes: number;
    events: { start: Date | string; stop: Date | string }[];
  }): boolean {
    const start = new Date(desiredStart);
    const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

    for (const event of events) {
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.stop);

      if (start < eventEnd && end > eventStart) {
        return false;
      }
    }

    return true;
  }

  findAvailableSlot({
    daysLimit,
    durationMinutes,
    events,
    workStart = 8,
    workEnd = 18
  }: {
    daysLimit: number;
    durationMinutes: number;
    events: { start: string | Date; stop: string | Date }[];
    workStart?: number;
    workEnd?: number;
  }): Date | null {
    if (daysLimit === undefined) {
      throw new Error("Urgency days needed");
    }

    const now = new Date();
    const durationMs = durationMinutes * 60 * 1000;

    const normalizedEvents = events
      .map(e => ({
        start: new Date(e.start),
        end: new Date(e.stop)
      }))
      .sort((a, b) => a.start.getTime() - b.start.getTime());

    for (let dayOffset = 0; dayOffset <= daysLimit; dayOffset++) {
      const day = new Date(now);
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() + dayOffset);

      const dayOfWeek = day.getDay(); 
      // Skip saturdays and sondays
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        // console.log(`${day} is weekend`);
        continue;
      }

      // start and end work times for that day
      const dayStart = new Date(day);
      dayStart.setHours(workStart, 0, 0, 0);

      const dayEnd = new Date(day);
      dayEnd.setHours(workEnd, 0, 0, 0);

      let effectiveDayStart = dayStart;
      if (dayOffset === 0 && now > dayStart) {
        effectiveDayStart = new Date(now);
      }

      // filter events of this day
      const dayEvents = normalizedEvents.filter(e =>
        e.start.toDateString() === day.toDateString()
      )

      this.printAndSendFeedback(`${dayEvents.length} events in ${day}`, "log");

      // if all free today, select the first time
      if (dayEvents.length === 0) {
        if (effectiveDayStart.getTime() + durationMs <= dayEnd.getTime()) {
          return effectiveDayStart;
        }
        continue;
      }

      // check if is posible before the first event of the day
      const firstEvent = dayEvents[0];
      if (effectiveDayStart.getTime() + durationMs <= firstEvent.start.getTime()) {
        return effectiveDayStart;
      }

      // console.log(`Not posible before the first event`);

      // check if is posible between the events of the day
      for (let i = 0; i < dayEvents.length - 1; i++) {
        const current = dayEvents[i];
        const next = dayEvents[i + 1];

        const gapStart = current.end;
        const gapEnd = next.start;

        if (gapStart.getTime() + durationMs <= gapEnd.getTime()) {
          return gapStart;
        }
      }

      // check if is posible before the last event of the day
      const lastEvent = dayEvents[dayEvents.length - 1];
      if (lastEvent.end.getTime() + durationMs <= dayEnd.getTime()) {
        return lastEvent.end;
      }

      this.printAndSendFeedback(`Not posible on ${day}`, "log");
    }

    // If not, this employee is not available
    return null;
}





    async getChats(){
        try {
            const chats = await this.chatRepository.find({
                relations: ['messages'],
                order: { 
                    created_at: 'DESC'
                },
            });
            return chats;
        } catch (error) {
            console.error(error);
            return {
                message: 'Error',
                error: error.message || 'Unknown error'
            };
        }
    }

    async getChat(chat_id: string){
      try {
          let current_chat = await this.chatRepository.findOne({
              where: { id: chat_id },
              relations: ['messages'],
              order: { 
                  messages: {
                      created_at: 'ASC'
                  }
              },
          });
          if (!current_chat){
              return {
                  message: 'Error',
                  error: 'Not chat found'
              };    
          }
          current_chat = {
            ...current_chat,
            messages: current_chat.messages.map((message: any) => {
              let contentParsed: any;
              try {
                contentParsed = JSON.parse(message.content);
              } catch (error) {
                return message;
              }
              if(contentParsed.type === "message_with_confirmation"){
                  return {
                    ...message,
                    confirmation: contentParsed.confirmation
                  }
              }
              if(contentParsed.type === "message_with_option"){
                  return {
                    ...message,
                    option: contentParsed.option
                  }
              }
              if(contentParsed.type === "step"){
                return {
                  ...message,
                  step: contentParsed.step
                }
              }
              if (contentParsed.type !== "tool_call" && contentParsed.type !== "metadata"){
                return message;
              }
              return null;
            }).filter(msg => msg)
          }
          return current_chat;
      } catch (error) {
          console.error(error);
          return {
              message: 'Error',
              error: error.message || 'Unknown error'
          };
      }
  }
}
