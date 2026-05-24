import { z } from "zod";
import { generatePDFSchema } from "./schema";
import { registerFont } from 'canvas';
import * as path from 'path';
import * as fs from 'fs';
import PdfPrinter from 'pdfmake';
import { ChartJSNodeCanvas } from 'chartjs-node-canvas';

registerFont(
  path.resolve(__dirname, '../assets', 'fonts', 'Roboto-Medium.ttf'),
  { family: 'Roboto', weight: 'normal', style: 'normal' }
);
registerFont(
  path.resolve(__dirname, '../assets', 'fonts', 'Roboto-BoldItalic.ttf'),
  { family: 'Roboto', weight: 'bold', style: 'italic' }
);

async function loadImage(relativePath: string): Promise<string> {
    const filePath = path.join(__dirname, '../assets', 'images', relativePath);
    if (!fs.existsSync(filePath)) {
        console.error(`Image file not found: ${filePath}`);
        throw new Error(`Image file not found: ${filePath}`);
    }
    const buffer = fs.readFileSync(filePath);
    return 'data:image/png;base64,' + buffer.toString('base64');
}

async function generateReport({
    invoice_id,
    customer_name,
    scheduled_date,
    customer_address,
    customer_phone,
    items
}: {
    invoice_id: string,
    customer_name: string,
    scheduled_date: string,
    customer_address: string,
    customer_phone: string,
    items: {
        name: string,
        service: string,
        description: string,
        unit_price: number
    }[]
}): Promise<{
    pdfUrl: string
}> {
    console.log(`Generating PDF`);
    let pdfUrl = '';

    const fonts = {
        Roboto: {
            normal:      path.join(__dirname, '../assets', 'fonts' , 'Roboto-Medium.ttf'),
            bold:        path.join(__dirname, '../assets', 'fonts' , 'Roboto-MediumItalic.ttf'),
            italics:     path.join(__dirname, '../assets', 'fonts' , 'Roboto-Medium.ttf'),
            bolditalics: path.join(__dirname, '../assets', 'fonts' , 'Roboto-BoldItalic.ttf'),
        }
    };

    // 1) Initialize PDF printer with fonts
    const printer = new PdfPrinter(fonts);

    // 2) Create PDF document definition
    const docDefinition = {
        pageSize: 'LETTER',
        pageMargins: [50, 40, 50, 60],

        background: (currentPage: number, pageSize: any) => {
            if (currentPage !== 1) return null;

            return {
            canvas: [
                // Fondo degradado simulado
                {
                type: 'rect',
                x: 0,
                y: 0,
                w: pageSize.width,
                h: 260,
                color: '#9FE0C3'
                },
                // Diagonal blanca
                {
                type: 'polyline',
                lineWidth: 0,
                closePath: true,
                points: [
                    { x: 0, y: 220 },
                    { x: pageSize.width, y: 200 },
                    { x: pageSize.width, y: 260 },
                    { x: 0, y: 260 }
                ],
                color: '#FFFFFF'
                }
            ]
            };
        },

        styles: {
            title: { fontSize: 26, bold: true },
            label: { fontSize: 10, bold: true },
            value: { fontSize: 10 },
            tableHeader: {
            bold: true,
            fillColor: '#CFEDE2',
            color: '#000',
            alignment: 'center'
            }
        },

        content: [
            // HEADER
            {
            columns: [
                {
                width: '*',
                stack: [
                    { text: 'INVOICE', style: 'title', marginBottom: 10 },
                    { text: 'Invoice Date', style: 'label' },
                    { text: new Date().toLocaleString("en-US", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric"
                    }), style: 'value', marginBottom: 8 },
                    { text: 'INVOICE NO.', style: 'label' },
                    { text: invoice_id, style: 'value' }
                ]
                },
                {
                width: 'auto',
                stack: [
                    { image: 'companyLogo', width: 110, alignment: 'right', marginBottom: 8 },
                    { text: 'HWT Haus- und Wassertechnik AG', bold: true },
                    { text: 'Industriestrasse 26\nCH-9434 Au SG\nTel: +41717475050\ninfo@hwt.ch', fontSize: 9 }
                ],
                alignment: 'right'
                }
            ],
            marginBottom: 5
            },

            // BILL TO
            {
            text: `BILL TO: ${customer_name}`,
            style: 'label',
            marginBottom: 5
            },
            {
            text: `
        ${new Date(scheduled_date).toLocaleString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        })}
        ${customer_address}
        ${customer_phone}`,
            fontSize: 10,
            marginBottom: 50
            },

            // TABLE
            {
            table: {
                widths: ['20%', '20%', '*', '15%'],
                body: [
                [
                    { text: 'HANDY', style: 'tableHeader' },
                    { text: 'SERVICE', style: 'tableHeader' },
                    { text: 'DESCRIPTION', style: 'tableHeader' },
                    { text: 'AMOUNT', style: 'tableHeader' }
                ],
                [
                    items[0].name,
                    items[0].service,
                    items[0].description,
                    `${items[0].unit_price} CH`
                ]
                ]
            },
            layout: 'lightHorizontalLines',
            marginBottom: 30
            },

            // TOTAL
            {
            columns: [
                { width: '*', text: '' },
                {
                width: 'auto',
                stack: [
                    { text: 'Total', bold: true, alignment: 'right' },
                    { text: `${items[0].unit_price} CH`, alignment: 'right' }
                ]
                }
            ]
            }
        ],

        images: {
            companyLogo: await loadImage('logo.png')
        }
    };


    return new Promise<string>((resolve, reject) => {
        // 3) Create PDF document
        const pdfDoc = printer.createPdfKitDocument(docDefinition as any);
        const buffers: Buffer[] = [];
        pdfDoc.on('data', (chunk: Buffer) => {
            buffers.push(chunk);
        });
        pdfDoc.on('error', (err: any) => {
            console.error('PDF generation error', err);
            reject(err);
        });
        pdfDoc.on('end', async () => {
            try {
                const pdfBuffer = Buffer.concat(buffers);
                console.log(`PDF document created.`);
                const file = {
                    originalname: `report`,
                    mimetype: 'application/pdf',
                    buffer: pdfBuffer,
                    ext: '.pdf'
                };
                const folder = `reports`;
                // Save PDF
                const filePath = path.join(__dirname, '../public', folder, `${invoice_id}${file.ext}`);
                fs.writeFileSync(filePath, file.buffer);
                pdfUrl = `http://localhost:3006/${folder}/${invoice_id}${file.ext}`;
                console.log(`PDF save on: ${pdfUrl}`);
                resolve(pdfUrl);
            } catch (error) {
                console.error('Error uploading PDF to cloud', error);
                reject(error);
            }
        });
        pdfDoc.end();
        return pdfUrl;
    });
}


export async function runTool(data: z.infer<typeof generatePDFSchema>) {
    try {
        const pdfUrl = await generateReport({
            invoice_id: data.invoice_id,
            customer_name: data.customer_name,
            scheduled_date: data.scheduled_date,
            customer_address: data.customer_address,
            customer_phone: data.customer_phone,
            items: data.items
        });
        return {
            message: "PDF Created",
            pdfUrl
        }
    } catch (error) {
        console.log(error);
        throw Error("Internal Server Error.");
    }
}
