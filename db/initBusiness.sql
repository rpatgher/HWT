-- Enable extentions
create EXTENSION if not exists vector;

drop table if exists service_orders CASCADE;
drop table if exists service_offer CASCADE;
drop table if exists staff CASCADE;

drop table if exists skills CASCADE;
drop table if exists staff_priority CASCADE;
drop table if exists staff_type CASCADE;
drop table if exists service_category CASCADE;
drop table if exists service_urgency CASCADE;

drop table if exists service_orders CASCADE;

create table skills(
    id INT PRIMARY KEY,
    description VARCHAR(255) NOT NULL
);
create table staff_type(
    id INT PRIMARY KEY,
    description VARCHAR(255) NOT NULL
);
create table staff_priority(
    id INT PRIMARY KEY,
    description VARCHAR(255) NOT NULL
);
create table staff(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_abr VARCHAR(255) NOT NULL,
    personnel_number INT NOT NULL,
    skills INT REFERENCES skills(id),
    type_id INT REFERENCES staff_type(id),
    priority_id INT REFERENCES staff_priority(id)
);

create table service_category(
    id INT PRIMARY KEY,
    description VARCHAR(255) NOT NULL
);
create table service_urgency(
    id INT PRIMARY KEY,
    days_gap INT NOT NULL,
    description VARCHAR(255) NOT NULL
);
create table service_offer(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id INT REFERENCES service_category(id),
    service_name VARCHAR(255) NOT NULL,
    service_description TEXT NOT NULL,
    time_effort FLOAT NOT NULL,
    urgency_id INT REFERENCES service_urgency(id),
    skill_level_id INT REFERENCES skills(id)
);
create table service_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_offer_id UUID REFERENCES service_offer(id),
    staff_id UUID REFERENCES staff(id),
    additional_staff_id UUID REFERENCES staff(id),
    people_needed INT,
    problem_description VARCHAR(500),
    customer_full_name VARCHAR(250),
    customer_address VARCHAR(250),
    customer_phone_number VARCHAR(25),
    customer_email VARCHAR(250),
    status VARCHAR(50) DEFAULT 'PENDING',
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    pdf_url VARCHAR(250),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

insert into "public"."skills" ("id", "description") values 
  ( 1, 'Trainee, 1st year'),
  ( 2, 'Trainee, 2nd year'),
  ( 3, 'Trainee, 3rd year'),
  ( 4, 'Trainee, 4th year'),
  ( 5, 'Installer 3 (Assistant Installer)'),
  ( 6, 'Installer 2 (Building Services Technician)'),
  ( 7, 'Installer 1 (B-Installer)'),
  ( 8, 'Installer 1 (A-Installer)'),
  ( 9, 'Repair Service Technician'),
  ( 10, 'Chief Technician');

insert into "public"."staff_type" ("id", "description") values 
  (1, 'Plumbing and Service Technicians'),
  (2, 'Piping Technicians');

insert into "public"."staff_priority" ("id", "description") values 
  (1, '1st Service Technician'),
  (2, '2nd Service Technician'),
  (3, '3rd Service Technician'),
  (4, 'Backup Service Technicians'),
  (5, 'Assistance');

insert into "public"."service_category" ("id", "description") values 
  (1, 'Innenbereich (Allgemein - Wohnung, Wohnzimmer, Flur, etc.)'),
  (2, 'Badezimmer'),
  (3, 'Küche'),
  (4, 'Technikraum/Keller'),
  (5, 'Außenbereich'),
  (6, 'Leitungsnetz/Hausinstallation (beireichsübergreifend)');

insert into "public"."service_urgency" ("id", "days_gap", "description") values 
  (1, 1, 'sofort (Notfall)'),
  (2, 1, 'innert 1 Tag'),
  (3, 2, 'innert 2 Tage'),
  (4, 3, 'innert 3 Tage'),
  (5, 5, 'innert 5 Tage');

insert into "public"."staff" (name_abr, personnel_number, skills, type_id, priority_id) values 
('AAR', 294, 8, 1, 3),
('AFI', 348, 6, 1, 4),
('ASA', 384, 9, 1, 3),
('BHA', 314, 9, 1, 4),
('BMA', 375, 2, 1, 5),
('CLE', 378, 3, 1, 5),
('DNI', 325, 9, 1, 1),
('EAH', 376, 2, 1, 5),
('IAM', 356, 3, 1, 5),
('JSH', 195, 10,1, 4),
('KBL', 270, 9, 1, 1),
('KMA', 385, 3, 1, 5),
('LMA', 311, 9, 1, 4),
('MZI', 305, 9, 1, 2),
('MAL', 382, 1, 1, 5),
('PFR', 354, 5, 1, 4),
('PDA', 377, 5, 1, 4),
('RMA', 329, 9, 1, 1),
('SMA', 332, 6, 1, 4),
('SER', 137, 10,1, 4),
('TSE', 334, 7, 1, 4),
('WGU', 193, 10,1, 4),
('AFL', 285, 8, 2, 1),
('BPA', 267, 9, 2, 2),
('HBE', 316, 6, 2, 3);


insert into service_offer (category_id, service_name, service_description, time_effort, urgency_id, skill_level_id) values 
(1, 'Sichtprüfung bei Wasserschaden', 'Leckortung, Feuchtigkeit messen', 2.0, 2, 9),
(1, 'Lecksuche bei Druckverlust', 'Kontrolle Rohre, Apparate, Ventile', 2.0, 4, 9),
(1, 'Hauptabsperrung überprüfen/ersetzen', 'Absperrventil innen prüfen', 1.0, 4, 9),
(1, 'Wasserschaden', '', 4.0, 1, 9),
(2, 'WC-Spülkasten reparieren', 'Dichtung, Füllventil, Mechanik', 1.0, 5, 9),
(2, 'WC ersetzen (z. B. Stand-/Wand-WC)', 'Demontage alt, Montage neu', 2.0, 5, 7),
(2, 'Lavabo-Armatur ersetzen', 'Neue Armatur montieren', 1.0, 5, 7),
(2, 'Syphon reinigen / ersetzen (Lavabo)', 'inkl. Demontage und Test', 1.0, 5, 7),
(2, 'Undichte Anschlüsse prüfen & beheben', 'z. B. bei WC, Lavabo, Dusche', 1.0, 5, 9),
(2, 'Ablaufverstopfung beheben', 'z. B. Dusche oder Lavabo', 1.0, 2, 9),
(2, 'Unterhalt Dusche / Entkalkung', 'Thermostat, Brause, Siebe reinigen', 1.0, 5, 7),
(2, 'Perlatoren wechseln', 'max. 3 Stück', 0.5, 5, 7),
(2, 'Wasserschaden', '', 4.0, 1, 9),
(3, 'Küchenarmatur ersetzen', 'Inkl. Anschluss prüfen', 1.0, 5, 7),
(3, 'Syphon reinigen / ersetzen', 'Unter Spüle', 1.0, 5, 7),
(3, 'Spülmaschine anschliessen', 'Wasser, Ablauf, Testlauf', 1.0, 3, 9),
(3, 'Verstopfung beheben (Spüle)', 'Mechanisch oder mit Spirale', 1.0, 2, 9),
(3, 'Perlator wechseln / entkalken', 'Wasserhahn', 0.25, 5, 7),
(3, 'Wasserschaden', '', 4.0, 1, 9),
(4, 'Boiler entkalken (bis 150L)', 'Entleeren, reinigen, prüfen', 3.0, 5, 9),
(4, 'Boiler entkalken (über 150L)', 'wie oben, aufwändiger', 4.0, 5, 9),
(4, 'Sicherheitsventil ersetzen (Boiler)', 'Inkl. Testlauf', 1.0, 5, 9),
(4, 'Wasserfilter reinigen / ersetzen', 'Rückspülung oder Kartuschenwechsel', 1.0, 5, 7),
(4, 'Enthärtungsanlage warten', 'Salzstand prüfen, Funktionstest', 1.0, 5, 9),
(4, 'Druckminderer prüfen / einstellen', 'Funktionskontrolle', 0.5, 5, 9),
(4, 'Hauswasserstation komplett warten', 'Filter, Druckregler, Absperrung', 1.5, 5, 9),
(4, 'Wasserschaden', '', 4.0, 1, 9),
(5, 'Aussenwasserhahn ersetzen', 'inkl. Dichtung, Montage', 1.0, 5, 9),
(5, 'Entleerung Aussenzapfstelle (Winterbetrieb)', 'Vorbereitung Frostschutz', 0.5, 5, 9),
(5, 'Wasseranschluss für Garten prüfen', 'Dichtigkeit, Funktion', 1.0, 5, 9),
(5, 'Wasserschaden', '', 4.0, 1, 9),
(6, 'Leitungsspülung (z. B. bei Rostwasser)', 'je nach Leitungslänge', 2.0, 5, 9),
(6, 'Tropfende Leitung / Muffe abdichten', 'z. B. Pressfitting, Hanfverbindung', 1.0, 3, 9),
(6, 'Druckprüfung durchführen', 'z. B. nach Sanierung oder Reparatur', 1.5, 5, 9),
(6, 'Absperrventil ersetzen (Kalt/Warm)', 'in Leitung oder Apparateanschluss', 1.0, 5, 9),
(6, 'Rohrbruch', '', 4.0, 1, 9);