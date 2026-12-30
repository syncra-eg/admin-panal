-- Syncra demo data (same records the front end shows). Load after schema.sql.
-- Every demo user signs in with password "admin". Replace before production.
SET NAMES utf8mb4;
START TRANSACTION;

INSERT INTO business_units (id, name, is_active) VALUES
  ('solutions', 'Tech Solutions', 1),
  ('academy', 'Academy', 0),
  ('training', 'Training', 0);

INSERT INTO users (id, name, email, password_hash, is_owner, is_active) VALUES
  ('u_omar', 'Omar Mohamed', 'omar@syncra.eg', '$2b$10$r77k12hiUfOBZBI.kxzlFOLhdSpZhBOoZRKrvGm0ZuTeG4lGKAGm.', 1, 1),
  ('u_sara', 'Sara Ahmed', 'sara@syncra.eg', '$2b$10$r77k12hiUfOBZBI.kxzlFOLhdSpZhBOoZRKrvGm0ZuTeG4lGKAGm.', 0, 1),
  ('u_marwan', 'Marwan Tarek', 'marwan@syncra.eg', '$2b$10$r77k12hiUfOBZBI.kxzlFOLhdSpZhBOoZRKrvGm0ZuTeG4lGKAGm.', 0, 1);

INSERT INTO memberships (user_id, unit_id, role) VALUES
  ('u_omar', 'solutions', 'admin'),
  ('u_omar', 'academy', 'admin'),
  ('u_omar', 'training', 'admin'),
  ('u_sara', 'solutions', 'sales'),
  ('u_marwan', 'solutions', 'automation');

INSERT INTO unit_settings (unit_id, company_name, company_email, company_phone, company_address, invoice_notes, currency) VALUES
  ('solutions', 'Syncra Solutions', 'hello@syncra.solutions', '+20 100 000 0000', 'Cairo, Egypt', 'Payment by bank transfer, InstaPay or Vodafone Cash within 7 days.', 'EGP');

INSERT INTO tags (id, unit_id, name) VALUES
  ('tag_0001', 'solutions', 'Hot'),
  ('tag_0002', 'solutions', 'Has website'),
  ('tag_0003', 'solutions', 'No website'),
  ('tag_0004', 'solutions', 'WhatsApp only'),
  ('tag_0005', 'solutions', 'Decision maker'),
  ('tag_0006', 'solutions', 'Budget OK'),
  ('tag_0007', 'solutions', 'Follow up');

INSERT INTO lost_reasons (id, unit_id, name, position) VALUES
  ('lr_0008', 'solutions', 'Price or budget', 0),
  ('lr_0009', 'solutions', 'Postponed decision', 1),
  ('lr_000a', 'solutions', 'No reply', 2),
  ('lr_000b', 'solutions', 'Chose a competitor', 3);

INSERT INTO doc_templates (id, unit_id, name, kind, url) VALUES
  ('tpl_quote', 'solutions', 'Standard quote', 'quote', 'https://docs.google.com/document/d/syncra-quote-template'),
  ('tpl_contract', 'solutions', 'Service contract', 'contract', 'https://docs.google.com/document/d/syncra-contract-template'),
  ('tpl_minutes', 'solutions', 'Discovery meeting minutes', 'minutes', 'https://docs.google.com/document/d/syncra-minutes-template'),
  ('tpl_handover', 'solutions', 'Final handover report', 'handover', 'https://docs.google.com/document/d/syncra-handover-template');

INSERT INTO services (id, unit_id, name, description, price_from, duration_days, is_recurring, is_active) VALUES
  ('svc_autoreply', 'solutions', 'Social media auto-reply', 'Smart automated replies to comments and messages on Facebook, Instagram and WhatsApp.', 12000, 10, 0, 1),
  ('svc_starter', 'solutions', 'Starter automation package', 'Connect website forms to Google Sheets and send instant WhatsApp notifications.', 8500, 5, 0, 1),
  ('svc_crm', 'solutions', 'Sales system (CRM)', 'A custom CRM setup with deal tracking and sales team performance reports.', 24000, 21, 0, 1),
  ('svc_custom', 'solutions', 'Custom automation', 'Design and build advanced custom n8n flows that connect the company''s internal systems.', 30000, 30, 0, 1),
  ('svc_care', 'solutions', 'Monthly support plan', 'Continuous flow monitoring, monthly updates and fast technical support.', 4000, 30, 1, 1);

INSERT INTO service_phases (id, service_id, position, name) VALUES
  ('ph_000c', 'svc_autoreply', 1, 'Discovery'),
  ('ph_000d', 'svc_autoreply', 2, 'Build'),
  ('ph_000e', 'svc_autoreply', 3, 'Testing'),
  ('ph_000f', 'svc_autoreply', 4, 'Live'),
  ('ph_000g', 'svc_autoreply', 5, 'Support'),
  ('ph_000h', 'svc_starter', 1, 'Discovery'),
  ('ph_000i', 'svc_starter', 2, 'Build'),
  ('ph_000j', 'svc_starter', 3, 'Live'),
  ('ph_000k', 'svc_crm', 1, 'Pipeline analysis'),
  ('ph_000l', 'svc_crm', 2, 'Setup & integration'),
  ('ph_000m', 'svc_crm', 3, 'Team training'),
  ('ph_000n', 'svc_crm', 4, 'Launch'),
  ('ph_000o', 'svc_custom', 1, 'Discovery'),
  ('ph_000p', 'svc_custom', 2, 'Build'),
  ('ph_000q', 'svc_custom', 3, 'Testing'),
  ('ph_000r', 'svc_custom', 4, 'Live'),
  ('ph_000s', 'svc_custom', 5, 'Support'),
  ('ph_000t', 'svc_care', 1, 'Onboarding'),
  ('ph_000u', 'svc_care', 2, 'Monthly support');

INSERT INTO clients (id, unit_id, name, contact_name, phone, email, city, industry, drive_url, status, created_at) VALUES
  ('cl_roastery', 'solutions', 'Roastery Café', 'Hossam Fikry', '+20 10 5566 7788', 'hello@roasterycaf.com', 'Cairo', 'Restaurants', 'https://drive.google.com/drive/folders/demo', 'active', '2026-10-29 10:05:00'),
  ('cl_karim', 'solutions', 'Dr. Karim Clinic', 'Dr. Karim Abdelrahman', '+20 11 2233 4455', 'hello@drkarimclinic.com', 'Giza', 'Healthcare', 'https://drive.google.com/drive/folders/demo', 'active', '2026-11-12 10:38:00'),
  ('cl_zahra', 'solutions', 'Zahra Clothing Brand', 'Zahra Ibrahim', '+20 12 9988 7766', 'hello@zahraclothingbrand.com', 'Alexandria', 'Retail', 'https://drive.google.com/drive/folders/demo', 'active', '2026-11-25 10:58:00'),
  ('cl_nile', 'solutions', 'Nile Dental Center', 'Dr. Mai Sherif', '+20 10 4455 1122', 'info@niledental.com', 'Cairo', 'Healthcare', 'https://drive.google.com/drive/folders/demo', 'paused', '2026-09-26 10:15:00');

INSERT INTO leads (id, unit_id, company, contact_name, phone, phone_digits, email, website, city, industry, source, stage, service_id, value, owner_id, notes, lost_reason, client_id, stage_changed_at, last_contact_at, next_follow_up_at, created_at) VALUES
  ('lead_alpha-fitness-gym', 'solutions', 'Alpha Fitness Gym', 'Ahmed Samir', '+20 10 1234 5678', '1012345678', 'ahmed@alphafitness.eg', 'alphafitness.eg', 'Cairo', 'Fitness', 'facebook', 'quote', 'svc_autoreply', 35000, 'u_omar', 'Owner wants automatic replies on Instagram and WhatsApp for membership prices. Two branches.', NULL, NULL, '2026-11-23 13:14:00', '2026-11-24 11:11:00', '2026-12-30 13:46:00', '2026-11-09 12:29:00'),
  ('lead_maadi-bistro', 'solutions', 'Maadi Bistro', 'Salma Radwan', '+20 11 1456 1573', '1114561573', 'salma@maadi-bistro.com', '', 'Mansoura', 'Restaurants', 'google_maps', 'new', 'svc_care', 6500, 'u_sara', '', NULL, NULL, '2026-12-18 11:11:00', NULL, NULL, '2026-12-01 09:33:00'),
  ('lead_koshary-el-tahrir-restaurant', 'solutions', 'Koshary El Tahrir Restaurant', 'Mahmoud El Shafei', '+20 11 6662 3146', '1166623146', 'mahmoud@koshary-el-tah.com', 'kosharyeltahrirrestaurant.com', 'Alexandria', 'Restaurants', 'google_maps', 'new', 'svc_starter', 18000, 'u_omar', '', NULL, NULL, '2026-10-30 17:53:00', NULL, NULL, '2026-10-22 12:37:00'),
  ('lead_al-nour-specialized-clinics', 'solutions', 'Al Nour Specialized Clinics', 'Dr. Karim Mansour', '+20 11 5941 5874', '1159415874', 'karim@al-nour-specia.com', 'alnourspecializedclinics.com', '6th of October', 'Healthcare', 'instagram', 'audit', 'svc_care', 4500, 'u_sara', '', NULL, NULL, '2026-12-26 09:10:00', '2026-12-27 16:41:00', '2026-12-28 10:38:00', '2026-12-19 16:21:00'),
  ('lead_delta-real-estate-office', 'solutions', 'Delta Real Estate Office', 'Mostafa El Gamal', '+20 15 4755 3818', '1547553818', '', '', 'New Cairo', 'Real estate', 'facebook', 'contacted', 'svc_starter', 13500, 'u_sara', '', NULL, NULL, '2026-10-27 18:43:00', '2026-10-27 11:28:00', NULL, '2026-10-20 15:29:00'),
  ('lead_fit-zone-club', 'solutions', 'Fit Zone Club', 'Khaled Nassar', '+20 11 3272 9457', '1132729457', '', '', 'New Cairo', 'Fitness', 'google_maps', 'new', 'svc_care', 6000, 'u_sara', '', NULL, NULL, '2026-12-01 17:17:00', NULL, '2026-12-30 11:38:00', '2026-10-19 16:18:00'),
  ('lead_nile-view-hotel', 'solutions', 'Nile View Hotel', 'Hany Fouad', '+20 10 9333 3700', '1093333700', '', 'nileviewhotel.com', 'Alexandria', 'Hospitality', 'facebook', 'new', 'svc_care', 6500, 'u_sara', '', NULL, NULL, '2026-12-29 13:34:00', NULL, NULL, '2026-12-08 11:05:00'),
  ('lead_cairo-smiles-dental', 'solutions', 'Cairo Smiles Dental', 'Dr. Mona Adel', '+20 11 8006 2735', '1180062735', '', 'cairosmilesdental.com', 'Giza', 'Healthcare', 'whatsapp', 'contacted', 'svc_custom', 56500, 'u_sara', '', NULL, NULL, '2026-12-29 15:35:00', '2026-12-29 10:10:00', NULL, '2026-12-27 11:54:00'),
  ('lead_zamalek-flowers', 'solutions', 'Zamalek Flowers', 'Nour Hassan', '+20 12 3311 1251', '1233111251', 'nour@zamalek-flower.com', '', 'Cairo', 'Retail', 'whatsapp', 'contacted', 'svc_starter', 18500, 'u_sara', '', NULL, NULL, '2026-12-10 14:35:00', '2026-12-13 16:24:00', '2027-01-02 10:32:00', '2026-11-22 18:06:00'),
  ('lead_heliopolis-kids-academy', 'solutions', 'Heliopolis Kids Academy', 'Rania Lotfy', '+20 11 4684 4277', '1146844277', 'rania@heliopolis-kid.com', 'heliopoliskidsacademy.com', 'Mansoura', 'Education', 'google_maps', 'contacted', 'svc_crm', 52500, 'u_omar', '', NULL, NULL, '2026-12-05 14:14:00', '2026-12-06 15:26:00', NULL, '2026-11-06 18:23:00'),
  ('lead_bab-el-louq-bakery', 'solutions', 'Bab El Louq Bakery', 'Ashraf Saleh', '+20 11 9257 3294', '1192573294', 'ashraf@bab-el-louq-ba.com', '', 'Cairo', 'Restaurants', 'facebook', 'lost', 'svc_care', 4500, 'u_sara', '', 'Postponed decision', NULL, '2026-12-04 12:24:00', '2026-12-05 13:16:00', NULL, '2026-11-06 12:58:00'),
  ('lead_giza-auto-parts', 'solutions', 'Giza Auto Parts', 'Tamer Wahba', '+20 11 2787 4662', '1127874662', 'tamer@giza-auto-part.com', 'gizaautoparts.com', 'New Cairo', 'Automotive', 'facebook', 'lost', 'svc_crm', 30000, 'u_omar', '', 'Price or budget', NULL, '2026-12-20 09:12:00', '2026-12-23 17:38:00', NULL, '2026-12-01 15:25:00'),
  ('lead_sahel-beach-rentals', 'solutions', 'Sahel Beach Rentals', 'Youssef Kamal', '+20 11 1894 9837', '1118949837', 'youssef@sahel-beach-re.com', 'sahelbeachrentals.com', 'Cairo', 'Real estate', 'facebook', 'quote', 'svc_autoreply', 22000, 'u_omar', '', NULL, NULL, '2026-12-06 13:31:00', '2026-12-08 12:27:00', NULL, '2026-11-10 12:22:00'),
  ('lead_glow-beauty-salon', 'solutions', 'Glow Beauty Salon', 'Dina Farouk', '+20 10 2810 7926', '1028107926', 'dina@glow-beauty-sa.com', 'glowbeautysalon.com', 'Giza', 'Beauty', 'google_maps', 'won', 'svc_custom', 42000, 'u_omar', '', NULL, NULL, '2026-12-04 14:03:00', '2026-12-07 10:26:00', NULL, '2026-11-18 16:51:00'),
  ('lead_urban-coffee-lab', 'solutions', 'Urban Coffee Lab', 'Omar Zaki', '+20 11 9611 9384', '1196119384', 'omar@urban-coffee-l.com', 'urbancoffeelab.com', 'Mansoura', 'Restaurants', 'google_maps', 'contacted', 'svc_starter', 11000, 'u_sara', '', NULL, NULL, '2026-12-24 12:31:00', '2026-12-27 14:29:00', '2026-12-27 10:45:00', '2026-12-13 10:13:00'),
  ('lead_tanta-furniture-house', 'solutions', 'Tanta Furniture House', 'Ibrahim Galal', '+20 10 1646 5850', '1016465850', '', 'tantafurniturehouse.com', 'Tanta', 'Retail', 'instagram', 'new', 'svc_crm', 39500, 'u_sara', '', NULL, NULL, '2026-12-10 13:20:00', NULL, NULL, '2026-10-24 18:31:00'),
  ('lead_smart-home-egypt', 'solutions', 'Smart Home Egypt', 'Ahmed Fathy', '+20 11 1515 6786', '1115156786', 'ahmed@smart-home-egy.com', 'smarthomeegypt.com', 'Tanta', 'Electronics', 'google_maps', 'new', 'svc_autoreply', 26500, 'u_omar', '', NULL, NULL, '2026-11-12 16:27:00', NULL, '2026-12-31 10:41:00', '2026-11-08 18:03:00'),
  ('lead_mansoura-optics', 'solutions', 'Mansoura Optics', 'Sherif Nabil', '+20 15 7368 6873', '1573686873', '', 'mansouraoptics.com', 'Tanta', 'Retail', 'google_maps', 'lost', 'svc_care', 8000, 'u_sara', '', 'Price or budget', NULL, '2026-10-21 11:00:00', '2026-10-21 11:34:00', NULL, '2026-10-17 09:38:00'),
  ('lead_elite-physio-center', 'solutions', 'Elite Physio Center', 'Dr. Heba Samy', '+20 10 8236 8498', '1082368498', '', '', 'Cairo', 'Healthcare', 'google_maps', 'quote', 'svc_starter', 15000, 'u_sara', '', NULL, NULL, '2026-12-25 14:05:00', '2026-12-27 09:04:00', NULL, '2026-10-20 16:44:00'),
  ('lead_pharaoh-tours', 'solutions', 'Pharaoh Tours', 'Mina Girgis', '+20 12 1160 1342', '1211601342', '', 'pharaohtours.com', 'Alexandria', 'Travel', 'website', 'contacted', 'svc_custom', 63000, 'u_sara', '', NULL, NULL, '2026-12-20 17:10:00', '2026-12-23 11:13:00', '2027-01-03 10:54:00', '2026-10-22 18:04:00'),
  ('lead_fresh-market-dokki', 'solutions', 'Fresh Market Dokki', 'Hassan Ali', '+20 10 9936 6540', '1099366540', 'hassan@fresh-market-d.com', '', 'Alexandria', 'Retail', 'google_maps', 'new', 'svc_crm', 43500, 'u_sara', '', NULL, NULL, '2026-12-20 12:11:00', NULL, NULL, '2026-12-18 14:08:00'),
  ('lead_pyramids-language-school', 'solutions', 'Pyramids Language School', 'Laila Mostafa', '+20 12 2443 4528', '1224434528', '', 'pyramidslanguageschool.com', 'Cairo', 'Education', 'facebook', 'won', 'svc_starter', 12000, 'u_sara', '', NULL, NULL, '2026-12-18 10:18:00', '2026-12-20 09:05:00', NULL, '2026-11-22 14:25:00'),
  ('lead_golden-spoon-catering', 'solutions', 'Golden Spoon Catering', 'Adel Hamdy', '+20 11 7988 2073', '1179882073', '', '', 'Mansoura', 'Restaurants', 'google_maps', 'lost', 'svc_starter', 17000, 'u_sara', '', 'Postponed decision', NULL, '2026-11-16 11:30:00', '2026-11-17 16:11:00', NULL, '2026-11-13 15:22:00'),
  ('lead_alex-marine-supplies', 'solutions', 'Alex Marine Supplies', 'Wael Hegazy', '+20 10 1885 7609', '1018857609', 'wael@alex-marine-su.com', 'alexmarinesupplies.com', 'Cairo', 'Industrial', 'whatsapp', 'new', 'svc_custom', 51500, 'u_omar', '', NULL, NULL, '2026-12-25 11:15:00', NULL, NULL, '2026-12-24 12:17:00'),
  ('lead_new-cairo-pediatrics', 'solutions', 'New Cairo Pediatrics', 'Dr. Amr Sobhy', '+20 10 5781 1455', '1057811455', '', 'newcairopediatrics.com', 'Tanta', 'Healthcare', 'referral', 'won', 'svc_autoreply', 18000, 'u_sara', '', NULL, NULL, '2026-11-17 13:23:00', '2026-11-18 10:53:00', NULL, '2026-10-23 18:53:00'),
  ('lead_lavender-spa', 'solutions', 'Lavender Spa', 'Yasmin Ezzat', '+20 10 3867 5392', '1038675392', 'yasmin@lavender-spa.com', '', 'Cairo', 'Beauty', 'facebook', 'negotiation', 'svc_starter', 14500, 'u_sara', '', NULL, NULL, '2026-11-22 12:49:00', '2026-11-22 14:53:00', '2026-12-31 10:03:00', '2026-11-22 09:04:00'),
  ('lead_ostool-car-rental', 'solutions', 'Ostool Car Rental', 'Karim Shawky', '+20 12 7398 2489', '1273982489', '', 'ostoolcarrental.com', 'Giza', 'Automotive', 'facebook', 'contacted', 'svc_custom', 49000, 'u_sara', '', NULL, NULL, '2026-12-11 10:41:00', '2026-12-13 10:32:00', NULL, '2026-11-23 17:08:00'),
  ('lead_october-gym', 'solutions', 'October Gym', 'Sameh Ragab', '+20 12 9467 6723', '1294676723', 'sameh@october-gym.com', 'octobergym.com', 'Giza', 'Fitness', 'website', 'new', 'svc_crm', 36000, 'u_omar', '', NULL, NULL, '2026-12-12 11:50:00', NULL, '2026-12-30 14:36:00', '2026-12-12 18:00:00'),
  ('lead_bloom-fashion', 'solutions', 'Bloom Fashion', 'Farida Hosny', '+20 15 9287 1500', '1592871500', 'farida@bloom-fashion.com', 'bloomfashion.com', '6th of October', 'Retail', 'google_maps', 'contacted', 'svc_care', 6000, 'u_sara', '', NULL, NULL, '2026-12-06 09:15:00', '2026-12-09 15:32:00', '2027-01-01 10:00:00', '2026-11-08 13:24:00'),
  ('lead_tech-hub-coworking', 'solutions', 'Tech Hub Coworking', 'Ziad Morsy', '+20 12 7986 2816', '1279862816', '', 'techhubcoworking.com', 'Sheikh Zayed', 'Services', 'facebook', 'contacted', 'svc_care', 6000, 'u_sara', '', NULL, NULL, '2026-12-27 14:22:00', '2026-12-29 09:43:00', NULL, '2026-11-19 13:40:00'),
  ('lead_sultan-grill', 'solutions', 'Sultan Grill', 'Fady Botros', '+20 12 1282 9197', '1212829197', 'fady@sultan-grill.com', '', 'Mansoura', 'Restaurants', 'facebook', 'contacted', 'svc_custom', 62500, 'u_sara', '', NULL, NULL, '2026-12-18 17:10:00', '2026-12-18 12:07:00', NULL, '2026-11-03 17:24:00'),
  ('lead_rehab-laundry', 'solutions', 'Rehab Laundry', 'Nabil Saad', '+20 11 2858 2749', '1128582749', 'nabil@rehab-laundry.com', '', '6th of October', 'Services', 'website', 'quote', 'svc_custom', 52500, 'u_omar', '', NULL, NULL, '2026-11-09 13:47:00', '2026-11-09 09:34:00', NULL, '2026-10-23 14:43:00'),
  ('lead_prime-properties', 'solutions', 'Prime Properties', 'Hesham Badr', '+20 15 4284 5778', '1542845778', '', 'primeproperties.com', 'Cairo', 'Real estate', 'google_maps', 'contacted', 'svc_autoreply', 13500, 'u_sara', '', NULL, NULL, '2026-12-20 18:49:00', '2026-12-21 12:09:00', NULL, '2026-12-19 10:07:00'),
  ('lead_little-stars-nursery', 'solutions', 'Little Stars Nursery', 'Mai Abdallah', '+20 11 1224 5832', '1112245832', 'mai@little-stars-n.com', '', 'Mansoura', 'Education', 'google_maps', 'new', 'svc_custom', 61000, 'u_sara', '', NULL, NULL, '2026-12-25 12:08:00', NULL, NULL, '2026-12-05 13:31:00'),
  ('lead_cleopatra-perfumes', 'solutions', 'Cleopatra Perfumes', 'Aya Ramzy', '+20 10 6572 9302', '1065729302', 'aya@cleopatra-perf.com', 'cleopatraperfumes.com', 'Cairo', 'Retail', 'google_maps', 'lost', 'svc_starter', 8500, 'u_sara', '', 'Chose a competitor', NULL, '2026-12-29 10:41:00', '2026-12-30 07:48:00', NULL, '2026-12-27 10:55:00'),
  ('lead_nasr-city-motors', 'solutions', 'Nasr City Motors', 'Ehab Lotfy', '+20 12 6958 2627', '1269582627', 'ehab@nasr-city-moto.com', 'nasrcitymotors.com', 'Alexandria', 'Automotive', 'instagram', 'contacted', 'svc_autoreply', 15000, 'u_omar', '', NULL, NULL, '2026-12-21 16:00:00', '2026-12-23 09:58:00', '2027-01-05 10:22:00', '2026-11-13 11:21:00'),
  ('lead_green-leaf-organic', 'solutions', 'Green Leaf Organic', 'Reem Shaker', '+20 11 6531 8407', '1165318407', 'reem@green-leaf-org.com', 'greenleaforganic.com', 'New Cairo', 'Retail', 'whatsapp', 'contacted', 'svc_crm', 31000, 'u_omar', '', NULL, NULL, '2026-12-21 14:23:00', '2026-12-21 10:17:00', '2027-01-02 10:50:00', '2026-12-15 13:04:00'),
  ('lead_vision-eye-clinic', 'solutions', 'Vision Eye Clinic', 'Dr. Tarek Helmy', '+20 15 7922 9946', '1579229946', 'tarek@vision-eye-cli.com', 'visioneyeclinic.com', 'Mansoura', 'Healthcare', 'referral', 'new', 'svc_autoreply', 22000, 'u_omar', '', NULL, NULL, '2026-11-24 18:20:00', NULL, NULL, '2026-11-09 11:56:00'),
  ('lead_pizza-station', 'solutions', 'Pizza Station', 'Mohamed Anwar', '+20 10 7850 3394', '1078503394', 'mohamed@pizza-station.com', '', 'Tanta', 'Restaurants', 'google_maps', 'new', 'svc_care', 5500, 'u_omar', '', NULL, NULL, '2026-12-24 17:08:00', NULL, '2027-01-04 10:49:00', '2026-12-22 15:07:00'),
  ('lead_elegant-weddings', 'solutions', 'Elegant Weddings', 'Nada Kamel', '+20 12 4918 9851', '1249189851', 'nada@elegant-weddin.com', '', 'Mansoura', 'Events', 'google_maps', 'quote', 'svc_crm', 31500, 'u_sara', '', NULL, NULL, '2026-12-05 15:40:00', '2026-12-07 10:06:00', '2027-01-03 10:02:00', '2026-11-29 18:56:00'),
  ('lead_sheikh-zayed-dental', 'solutions', 'Sheikh Zayed Dental', 'Dr. Rana Saber', '+20 10 5852 9520', '1058529520', '', 'sheikhzayeddental.com', 'Mansoura', 'Healthcare', 'referral', 'contacted', 'svc_crm', 48000, 'u_omar', '', NULL, NULL, '2026-11-28 11:36:00', '2026-11-30 12:15:00', '2027-01-02 10:12:00', '2026-11-21 14:10:00'),
  ('lead_power-gym-maadi', 'solutions', 'Power Gym Maadi', 'Hossam Eid', '+20 10 9010 6634', '1090106634', 'hossam@power-gym-maad.com', 'powergymmaadi.com', 'Tanta', 'Fitness', 'website', 'won', 'svc_care', 6000, 'u_omar', '', NULL, NULL, '2026-12-29 14:32:00', '2026-12-30 08:23:00', NULL, '2026-12-29 11:23:00'),
  ('lead_book-corner', 'solutions', 'Book Corner', 'Ola Mahmoud', '+20 10 4456 9126', '1044569126', 'ola@book-corner.com', 'bookcorner.com', '6th of October', 'Retail', 'facebook', 'quote', 'svc_crm', 50500, 'u_sara', '', NULL, NULL, '2026-11-04 14:47:00', '2026-11-05 14:59:00', '2027-01-02 10:11:00', '2026-10-23 13:48:00'),
  ('lead_shams-solar', 'solutions', 'Shams Solar', 'Mostafa Riad', '+20 15 6934 9623', '1569349623', 'mostafa@shams-solar.com', '', 'Cairo', 'Industrial', 'google_maps', 'audit', 'svc_starter', 12500, 'u_omar', '', NULL, NULL, '2026-12-25 17:34:00', '2026-12-26 17:28:00', NULL, '2026-12-04 10:52:00'),
  ('lead_crave-burger', 'solutions', 'Crave Burger', 'Seif Ashraf', '+20 12 6684 3476', '1266843476', 'seif@crave-burger.com', 'craveburger.com', 'Cairo', 'Restaurants', 'facebook', 'new', 'svc_custom', 51500, 'u_sara', '', NULL, NULL, '2026-12-14 17:29:00', NULL, '2027-01-02 10:40:00', '2026-10-20 16:24:00'),
  ('lead_royal-clinic-derma', 'solutions', 'Royal Clinic Derma', 'Dr. Sally Nour', '+20 10 1401 5841', '1014015841', '', 'royalclinicderma.com', '6th of October', 'Healthcare', 'google_maps', 'audit', 'svc_care', 6000, 'u_sara', '', NULL, NULL, '2026-12-24 10:11:00', '2026-12-26 17:32:00', NULL, '2026-12-01 16:40:00'),
  ('lead_masr-logistics', 'solutions', 'Masr Logistics', 'Gamal Fekry', '+20 11 4404 1974', '1144041974', 'gamal@masr-logistics.com', '', 'Giza', 'Services', 'facebook', 'contacted', 'svc_custom', 38000, 'u_sara', '', NULL, NULL, '2026-11-14 16:26:00', '2026-11-17 13:44:00', '2026-12-31 10:33:00', '2026-11-11 18:47:00'),
  ('lead_cozy-home-decor', 'solutions', 'Cozy Home Decor', 'Hend Yehia', '+20 10 9189 5684', '1091895684', 'hend@cozy-home-deco.com', 'cozyhomedecor.com', '6th of October', 'Retail', 'google_maps', 'new', 'svc_custom', 57500, 'u_sara', '', NULL, NULL, '2026-12-30 08:42:00', NULL, '2027-01-01 10:58:00', '2026-12-20 16:42:00'),
  ('lead_downtown-barber', 'solutions', 'Downtown Barber', 'Ayman Said', '+20 11 3333 3851', '1133333851', 'ayman@downtown-barbe.com', '', 'Sheikh Zayed', 'Beauty', 'instagram', 'new', 'svc_custom', 54000, 'u_omar', '', NULL, NULL, '2026-12-13 15:29:00', NULL, '2026-12-31 10:46:00', '2026-12-01 09:34:00'),
  ('lead_oasis-water-parks', 'solutions', 'Oasis Water Parks', 'Sherif Lotfy', '+20 12 6230 8172', '1262308172', '', '', 'Tanta', 'Hospitality', 'google_maps', 'audit', 'svc_care', 5000, 'u_omar', '', NULL, NULL, '2026-12-11 14:56:00', '2026-12-11 15:56:00', NULL, '2026-12-07 15:57:00'),
  ('lead_swift-courier', 'solutions', 'Swift Courier', 'Bassem Adly', '+20 12 4962 6786', '1249626786', 'bassem@swift-courier.com', '', 'Mansoura', 'Services', 'instagram', 'new', 'svc_care', 7500, 'u_omar', '', NULL, NULL, '2026-11-25 16:41:00', NULL, '2027-01-05 10:22:00', '2026-10-18 16:15:00'),
  ('lead_mediterranean-fish-market', 'solutions', 'Mediterranean Fish Market', 'Ramy Fawzy', '+20 15 4075 3846', '1540753846', '', 'mediterraneanfishmarket.com', 'Alexandria', 'Restaurants', 'google_maps', 'negotiation', 'svc_care', 7500, 'u_omar', '', NULL, NULL, '2026-12-18 18:44:00', '2026-12-20 09:27:00', NULL, '2026-12-11 13:48:00'),
  ('lead_pro-dental-lab', 'solutions', 'Pro Dental Lab', 'Dr. Waleed Zein', '+20 12 5329 8552', '1253298552', '', 'prodentallab.com', 'Giza', 'Healthcare', 'referral', 'quote', 'svc_care', 8500, 'u_sara', '', NULL, NULL, '2026-12-26 17:58:00', '2026-12-26 10:00:00', NULL, '2026-11-01 17:19:00'),
  ('lead_blue-lagoon-diving', 'solutions', 'Blue Lagoon Diving', 'Ali Mekky', '+20 10 8517 7413', '1085177413', '', '', 'Giza', 'Travel', 'whatsapp', 'negotiation', 'svc_custom', 63500, 'u_omar', '', NULL, NULL, '2026-12-29 18:47:00', '2026-12-30 07:37:00', '2027-01-01 10:56:00', '2026-10-23 16:13:00'),
  ('lead_hayat-pharmacy', 'solutions', 'Hayat Pharmacy', 'Dr. Sameh Nasr', '+20 12 9435 1091', '1294351091', '', 'hayatpharmacy.com', 'Alexandria', 'Healthcare', 'google_maps', 'audit', 'svc_crm', 26000, 'u_omar', '', NULL, NULL, '2026-12-25 10:23:00', '2026-12-25 15:43:00', '2026-12-28 10:02:00', '2026-12-06 16:52:00'),
  ('lead_saray-events-hall', 'solutions', 'Saray Events Hall', 'Khaled Abdelaziz', '+20 10 5802 1577', '1058021577', '', '', 'Mansoura', 'Events', 'website', 'contacted', 'svc_autoreply', 18500, 'u_omar', '', NULL, NULL, '2026-12-25 13:50:00', '2026-12-28 16:24:00', NULL, '2026-11-23 16:21:00'),
  ('lead_kids-planet-toys', 'solutions', 'Kids Planet Toys', 'Marwa Hany', '+20 10 8519 4869', '1085194869', '', '', 'Tanta', 'Retail', 'whatsapp', 'lost', 'svc_autoreply', 18000, 'u_sara', '', 'Price or budget', NULL, '2026-11-30 13:46:00', '2026-11-30 15:42:00', NULL, '2026-11-23 13:31:00'),
  ('lead_ebda3-print-shop', 'solutions', 'Ebda3 Print Shop', 'Tarek Mounir', '+20 12 8210 5812', '1282105812', '', '', 'Giza', 'Services', 'facebook', 'lost', 'svc_autoreply', 26000, 'u_omar', '', 'No reply', NULL, '2026-12-09 11:00:00', '2026-12-10 14:19:00', NULL, '2026-11-20 11:48:00'),
  ('lead_roastery-caf', 'solutions', 'Roastery Café', 'Hossam Fikry', '+20 15 7017 3185', '1570173185', 'hossam@roastery-caf.com', 'roasterycaf.com', 'Alexandria', 'Restaurants', 'website', 'won', 'svc_starter', 13000, 'u_sara', '', NULL, 'cl_roastery', '2026-10-29 10:02:00', '2026-12-05 10:09:00', NULL, '2026-10-25 14:17:00'),
  ('lead_dr-karim-clinic', 'solutions', 'Dr. Karim Clinic', 'Dr. Karim Abdelrahman', '+20 12 9716 1487', '1297161487', 'karim@dr-karim-clini.com', '', 'Giza', 'Healthcare', 'facebook', 'won', 'svc_starter', 16000, 'u_sara', '', NULL, 'cl_karim', '2026-11-12 10:43:00', '2026-12-11 15:04:00', NULL, '2026-11-22 18:01:00'),
  ('lead_zahra-clothing-brand', 'solutions', 'Zahra Clothing Brand', 'Zahra Ibrahim', '+20 15 5255 3894', '1552553894', 'zahra@zahra-clothing.com', '', 'Giza', 'Retail', 'instagram', 'won', 'svc_autoreply', 22500, 'u_omar', '', NULL, 'cl_zahra', '2026-11-25 10:16:00', '2026-12-25 15:15:00', NULL, '2026-11-21 09:55:00'),
  ('lead_maestro-music-academy', 'solutions', 'Maestro Music Academy', 'Hany Shenouda', '+20 11 4051 8963', '1140518963', 'hany@maestro-music-.com', 'maestromusicacademy.com', 'Alexandria', 'Education', 'facebook', 'negotiation', 'svc_crm', 43500, 'u_omar', '', NULL, NULL, '2026-12-28 09:40:00', '2026-12-29 11:06:00', '2027-01-04 10:34:00', '2026-11-30 09:06:00');

INSERT INTO lead_tags (lead_id, tag_id) VALUES
  ('lead_alpha-fitness-gym', 'tag_0001'),
  ('lead_alpha-fitness-gym', 'tag_0005'),
  ('lead_maadi-bistro', 'tag_0006'),
  ('lead_maadi-bistro', 'tag_0003'),
  ('lead_koshary-el-tahrir-restaurant', 'tag_0005'),
  ('lead_al-nour-specialized-clinics', 'tag_0006'),
  ('lead_delta-real-estate-office', 'tag_0002'),
  ('lead_fit-zone-club', 'tag_0006'),
  ('lead_nile-view-hotel', 'tag_0005'),
  ('lead_cairo-smiles-dental', 'tag_0001'),
  ('lead_zamalek-flowers', 'tag_0001'),
  ('lead_zamalek-flowers', 'tag_0002'),
  ('lead_heliopolis-kids-academy', 'tag_0001'),
  ('lead_bab-el-louq-bakery', 'tag_0002'),
  ('lead_giza-auto-parts', 'tag_0005'),
  ('lead_sahel-beach-rentals', 'tag_0002'),
  ('lead_glow-beauty-salon', 'tag_0002'),
  ('lead_glow-beauty-salon', 'tag_0006'),
  ('lead_urban-coffee-lab', 'tag_0002'),
  ('lead_tanta-furniture-house', 'tag_0003'),
  ('lead_tanta-furniture-house', 'tag_0006'),
  ('lead_smart-home-egypt', 'tag_0005'),
  ('lead_mansoura-optics', 'tag_0003'),
  ('lead_elite-physio-center', 'tag_0003'),
  ('lead_pharaoh-tours', 'tag_0002'),
  ('lead_fresh-market-dokki', 'tag_0007'),
  ('lead_fresh-market-dokki', 'tag_0001'),
  ('lead_pyramids-language-school', 'tag_0001'),
  ('lead_golden-spoon-catering', 'tag_0007'),
  ('lead_alex-marine-supplies', 'tag_0002'),
  ('lead_new-cairo-pediatrics', 'tag_0002'),
  ('lead_lavender-spa', 'tag_0001'),
  ('lead_ostool-car-rental', 'tag_0006'),
  ('lead_ostool-car-rental', 'tag_0002'),
  ('lead_october-gym', 'tag_0002'),
  ('lead_bloom-fashion', 'tag_0006'),
  ('lead_tech-hub-coworking', 'tag_0006'),
  ('lead_sultan-grill', 'tag_0001'),
  ('lead_sultan-grill', 'tag_0005'),
  ('lead_rehab-laundry', 'tag_0004'),
  ('lead_rehab-laundry', 'tag_0001'),
  ('lead_prime-properties', 'tag_0005'),
  ('lead_prime-properties', 'tag_0003'),
  ('lead_little-stars-nursery', 'tag_0006'),
  ('lead_cleopatra-perfumes', 'tag_0003'),
  ('lead_nasr-city-motors', 'tag_0001'),
  ('lead_nasr-city-motors', 'tag_0007'),
  ('lead_green-leaf-organic', 'tag_0007'),
  ('lead_green-leaf-organic', 'tag_0003'),
  ('lead_vision-eye-clinic', 'tag_0003'),
  ('lead_vision-eye-clinic', 'tag_0005'),
  ('lead_pizza-station', 'tag_0004'),
  ('lead_elegant-weddings', 'tag_0002'),
  ('lead_elegant-weddings', 'tag_0007'),
  ('lead_sheikh-zayed-dental', 'tag_0002'),
  ('lead_power-gym-maadi', 'tag_0005'),
  ('lead_book-corner', 'tag_0001'),
  ('lead_shams-solar', 'tag_0006'),
  ('lead_crave-burger', 'tag_0003'),
  ('lead_royal-clinic-derma', 'tag_0001'),
  ('lead_masr-logistics', 'tag_0007'),
  ('lead_cozy-home-decor', 'tag_0007'),
  ('lead_cozy-home-decor', 'tag_0001'),
  ('lead_downtown-barber', 'tag_0001'),
  ('lead_oasis-water-parks', 'tag_0004'),
  ('lead_oasis-water-parks', 'tag_0006'),
  ('lead_swift-courier', 'tag_0001'),
  ('lead_swift-courier', 'tag_0006'),
  ('lead_mediterranean-fish-market', 'tag_0007'),
  ('lead_pro-dental-lab', 'tag_0006'),
  ('lead_blue-lagoon-diving', 'tag_0007'),
  ('lead_hayat-pharmacy', 'tag_0005'),
  ('lead_saray-events-hall', 'tag_0003'),
  ('lead_kids-planet-toys', 'tag_0006'),
  ('lead_kids-planet-toys', 'tag_0003'),
  ('lead_ebda3-print-shop', 'tag_0005'),
  ('lead_ebda3-print-shop', 'tag_0007'),
  ('lead_roastery-caf', 'tag_0001'),
  ('lead_dr-karim-clinic', 'tag_0003'),
  ('lead_zahra-clothing-brand', 'tag_0004'),
  ('lead_maestro-music-academy', 'tag_0003'),
  ('lead_maestro-music-academy', 'tag_0002');

INSERT INTO projects (id, unit_id, client_id, service_id, owner_id, name, stage, value, start_date, due_date, drive_url, created_at) VALUES
  ('prj_roastery', 'solutions', 'cl_roastery', 'svc_autoreply', 'u_marwan', 'Social media auto-reply', 'testing', 30000, '2026-11-20', '2027-01-02', 'https://drive.google.com/drive/folders/demo', '2026-11-20 10:46:00'),
  ('prj_karim', 'solutions', 'cl_karim', 'svc_crm', 'u_marwan', 'Patient booking CRM', 'build', 26000, '2026-12-10', '2027-01-11', 'https://drive.google.com/drive/folders/demo', '2026-12-10 10:27:00'),
  ('prj_zahra', 'solutions', 'cl_zahra', 'svc_crm', 'u_omar', 'Full sales system', 'discovery', 20000, '2026-12-24', '2027-01-23', 'https://drive.google.com/drive/folders/demo', '2026-12-24 10:14:00'),
  ('prj_karim_care', 'solutions', 'cl_karim', 'svc_care', 'u_marwan', 'Monthly care plan', 'support', 5200, '2026-11-15', '2027-01-14', '', '2026-11-15 10:08:00'),
  ('prj_nile', 'solutions', 'cl_nile', 'svc_starter', 'u_marwan', 'Website form to WhatsApp', 'live', 9000, '2026-10-01', '2026-10-11', '', '2026-10-01 10:09:00');

INSERT INTO automations (id, unit_id, project_id, name, status, runs_count) VALUES
  ('flow_000v', 'solutions', 'prj_roastery', 'Roastery_AutoReply', 'active', 1240),
  ('flow_000w', 'solutions', 'prj_karim', 'Karim_Bookings_Sync', 'paused', 86),
  ('flow_000x', 'solutions', 'prj_karim_care', 'Karim_Reminders', 'active', 412),
  ('flow_000y', 'solutions', 'prj_nile', 'Nile_Form_Alerts', 'error', 2310);

INSERT INTO tasks (id, unit_id, project_id, lead_id, assignee_id, title, status, priority, due_date, created_at) VALUES
  ('task_1', 'solutions', 'prj_roastery', NULL, 'u_marwan', 'Set up customer reply templates', 'done', 'medium', '2026-12-25', '2026-12-28 10:22:00'),
  ('task_2', 'solutions', 'prj_roastery', NULL, 'u_marwan', 'Connect Meta API to the Facebook page', 'done', 'high', '2026-12-27', '2026-12-17 10:49:00'),
  ('task_3', 'solutions', 'prj_roastery', NULL, 'u_marwan', 'Test the n8n flow on live messages', 'review', 'high', '2026-12-30', '2026-12-15 10:30:00'),
  ('task_4', 'solutions', 'prj_roastery', NULL, 'u_omar', 'Review the price list with the client', 'doing', 'medium', '2026-12-31', '2026-12-21 10:34:00'),
  ('task_5', 'solutions', 'prj_roastery', NULL, 'u_omar', 'Handover meeting and training', 'todo', 'low', '2027-01-02', '2026-12-12 10:17:00'),
  ('task_6', 'solutions', 'prj_karim', NULL, 'u_marwan', 'Map the booking flow with reception', 'done', 'high', '2026-12-20', '2026-12-21 10:44:00'),
  ('task_7', 'solutions', 'prj_karim', NULL, 'u_marwan', 'Build the patients table and stages', 'doing', 'high', '2027-01-01', '2026-12-11 10:42:00'),
  ('task_8', 'solutions', 'prj_karim', NULL, 'u_marwan', 'WhatsApp reminder 24h before visits', 'todo', 'medium', '2027-01-05', '2026-12-17 10:57:00'),
  ('task_9', 'solutions', 'prj_zahra', NULL, 'u_omar', 'Discovery call: current sales process', 'doing', 'high', '2026-12-30', '2026-12-27 10:58:00'),
  ('task_10', 'solutions', 'prj_zahra', NULL, 'u_sara', 'Collect product catalog sheet', 'todo', 'medium', '2027-01-03', '2026-12-25 10:15:00'),
  ('task_11', 'solutions', 'prj_nile', NULL, 'u_marwan', 'Fix failing WhatsApp alert node', 'todo', 'high', '2026-12-29', '2026-12-12 10:24:00'),
  ('task_12', 'solutions', NULL, 'lead_alpha-fitness-gym', 'u_omar', 'Send revised quote to Alpha Fitness', 'todo', 'high', '2026-12-30', '2026-12-13 10:58:00'),
  ('task_13', 'solutions', NULL, NULL, 'u_omar', 'Prepare December report for founders', 'todo', 'low', '2027-01-04', '2026-12-17 10:47:00');

INSERT INTO activities (id, unit_id, lead_id, client_id, project_id, user_id, type, body, meta, created_at) VALUES
  ('act_1', 'solutions', 'lead_alpha-fitness-gym', NULL, NULL, 'u_omar', 'system', NULL, '{"event":"created","source":"facebook"}', '2026-11-09 12:29:00'),
  ('act_2', 'solutions', 'lead_alpha-fitness-gym', NULL, NULL, 'u_omar', 'whatsapp', 'Sent WhatsApp intro and demo video', NULL, '2026-11-24 11:11:00'),
  ('act_3', 'solutions', 'lead_alpha-fitness-gym', NULL, NULL, 'u_omar', 'stage', NULL, '{"event":"stage","stage":"quote"}', '2026-11-23 13:14:00'),
  ('act_4', 'solutions', 'lead_maadi-bistro', NULL, NULL, 'u_sara', 'system', NULL, '{"event":"created","source":"google_maps"}', '2026-12-01 09:33:00'),
  ('act_5', 'solutions', 'lead_koshary-el-tahrir-restaurant', NULL, NULL, 'u_omar', 'system', NULL, '{"event":"created","source":"google_maps"}', '2026-10-22 12:37:00'),
  ('act_6', 'solutions', 'lead_al-nour-specialized-clinics', NULL, NULL, 'u_sara', 'system', NULL, '{"event":"created","source":"instagram"}', '2026-12-19 16:21:00'),
  ('act_7', 'solutions', 'lead_al-nour-specialized-clinics', NULL, NULL, 'u_sara', 'whatsapp', 'Talked to the owner, wants to see a demo', NULL, '2026-12-27 16:41:00'),
  ('act_8', 'solutions', 'lead_al-nour-specialized-clinics', NULL, NULL, 'u_sara', 'stage', NULL, '{"event":"stage","stage":"audit"}', '2026-12-26 09:10:00'),
  ('act_9', 'solutions', 'lead_delta-real-estate-office', NULL, NULL, 'u_sara', 'system', NULL, '{"event":"created","source":"facebook"}', '2026-10-20 15:29:00'),
  ('act_10', 'solutions', 'lead_delta-real-estate-office', NULL, NULL, 'u_sara', 'call', 'First call, interested and asked for prices', NULL, '2026-10-27 11:28:00'),
  ('act_11', 'solutions', 'lead_delta-real-estate-office', NULL, NULL, 'u_sara', 'stage', NULL, '{"event":"stage","stage":"contacted"}', '2026-10-27 18:43:00'),
  ('act_12', 'solutions', 'lead_fit-zone-club', NULL, NULL, 'u_sara', 'system', NULL, '{"event":"created","source":"google_maps"}', '2026-10-19 16:18:00'),
  ('act_13', 'solutions', 'lead_nile-view-hotel', NULL, NULL, 'u_sara', 'system', NULL, '{"event":"created","source":"facebook"}', '2026-12-08 11:05:00'),
  ('act_14', 'solutions', 'lead_cairo-smiles-dental', NULL, NULL, 'u_sara', 'system', NULL, '{"event":"created","source":"whatsapp"}', '2026-12-27 11:54:00'),
  ('act_15', 'solutions', 'lead_cairo-smiles-dental', NULL, NULL, 'u_sara', 'call', 'Sent WhatsApp intro and demo video', NULL, '2026-12-29 10:10:00'),
  ('act_16', 'solutions', 'lead_cairo-smiles-dental', NULL, NULL, 'u_sara', 'stage', NULL, '{"event":"stage","stage":"contacted"}', '2026-12-29 15:35:00'),
  ('act_17', 'solutions', 'lead_zamalek-flowers', NULL, NULL, 'u_sara', 'system', NULL, '{"event":"created","source":"whatsapp"}', '2026-11-22 18:06:00'),
  ('act_18', 'solutions', 'lead_zamalek-flowers', NULL, NULL, 'u_sara', 'call', 'Talked to the owner, wants to see a demo', NULL, '2026-12-13 16:24:00'),
  ('act_19', 'solutions', 'lead_zamalek-flowers', NULL, NULL, 'u_sara', 'stage', NULL, '{"event":"stage","stage":"contacted"}', '2026-12-10 14:35:00'),
  ('act_20', 'solutions', 'lead_heliopolis-kids-academy', NULL, NULL, 'u_omar', 'system', NULL, '{"event":"created","source":"google_maps"}', '2026-11-06 18:23:00'),
  ('act_21', 'solutions', 'lead_heliopolis-kids-academy', NULL, NULL, 'u_omar', 'whatsapp', 'First call, interested and asked for prices', NULL, '2026-12-06 15:26:00'),
  ('act_22', 'solutions', 'lead_heliopolis-kids-academy', NULL, NULL, 'u_omar', 'stage', NULL, '{"event":"stage","stage":"contacted"}', '2026-12-05 14:14:00'),
  ('act_23', 'solutions', 'lead_bab-el-louq-bakery', NULL, NULL, 'u_sara', 'system', NULL, '{"event":"created","source":"facebook"}', '2026-11-06 12:58:00'),
  ('act_24', 'solutions', 'lead_bab-el-louq-bakery', NULL, NULL, 'u_sara', 'call', 'Talked to the owner, wants to see a demo', NULL, '2026-12-05 13:16:00'),
  ('act_25', 'solutions', 'lead_bab-el-louq-bakery', NULL, NULL, 'u_sara', 'stage', NULL, '{"event":"stage","stage":"lost"}', '2026-12-04 12:24:00'),
  ('act_26', 'solutions', 'lead_giza-auto-parts', NULL, NULL, 'u_omar', 'system', NULL, '{"event":"created","source":"facebook"}', '2026-12-01 15:25:00'),
  ('act_27', 'solutions', 'lead_giza-auto-parts', NULL, NULL, 'u_omar', 'call', 'Talked to the owner, wants to see a demo', NULL, '2026-12-23 17:38:00'),
  ('act_28', 'solutions', 'lead_giza-auto-parts', NULL, NULL, 'u_omar', 'stage', NULL, '{"event":"stage","stage":"lost"}', '2026-12-20 09:12:00'),
  ('act_29', 'solutions', 'lead_sahel-beach-rentals', NULL, NULL, 'u_omar', 'system', NULL, '{"event":"created","source":"facebook"}', '2026-11-10 12:22:00'),
  ('act_30', 'solutions', 'lead_sahel-beach-rentals', NULL, NULL, 'u_omar', 'whatsapp', 'Talked to the owner, wants to see a demo', NULL, '2026-12-08 12:27:00'),
  ('act_31', 'solutions', 'lead_sahel-beach-rentals', NULL, NULL, 'u_omar', 'stage', NULL, '{"event":"stage","stage":"quote"}', '2026-12-06 13:31:00'),
  ('act_32', 'solutions', 'lead_glow-beauty-salon', NULL, NULL, 'u_omar', 'system', NULL, '{"event":"created","source":"google_maps"}', '2026-11-18 16:51:00'),
  ('act_33', 'solutions', 'lead_glow-beauty-salon', NULL, NULL, 'u_omar', 'call', 'Sent WhatsApp intro and demo video', NULL, '2026-12-07 10:26:00'),
  ('act_34', 'solutions', 'lead_glow-beauty-salon', NULL, NULL, 'u_omar', 'stage', NULL, '{"event":"stage","stage":"won"}', '2026-12-04 14:03:00'),
  ('act_35', 'solutions', 'lead_urban-coffee-lab', NULL, NULL, 'u_sara', 'system', NULL, '{"event":"created","source":"google_maps"}', '2026-12-13 10:13:00'),
  ('act_36', 'solutions', 'lead_urban-coffee-lab', NULL, NULL, 'u_sara', 'call', 'First call, interested and asked for prices', NULL, '2026-12-27 14:29:00'),
  ('act_37', 'solutions', 'lead_urban-coffee-lab', NULL, NULL, 'u_sara', 'stage', NULL, '{"event":"stage","stage":"contacted"}', '2026-12-24 12:31:00'),
  ('act_38', 'solutions', 'lead_tanta-furniture-house', NULL, NULL, 'u_sara', 'system', NULL, '{"event":"created","source":"instagram"}', '2026-10-24 18:31:00'),
  ('act_39', 'solutions', 'lead_smart-home-egypt', NULL, NULL, 'u_omar', 'system', NULL, '{"event":"created","source":"google_maps"}', '2026-11-08 18:03:00'),
  ('act_40', 'solutions', 'lead_mansoura-optics', NULL, NULL, 'u_sara', 'system', NULL, '{"event":"created","source":"google_maps"}', '2026-10-17 09:38:00');

INSERT INTO quotes (id, unit_id, number, lead_id, client_id, status, discount_pct, issue_date, valid_until, notes, created_by) VALUES
  ('q_1', 'solutions', 'Q-2026-031', 'lead_alpha-fitness-gym', NULL, 'sent', 0, '2026-12-26', '2027-01-09', '', 'u_omar'),
  ('q_2', 'solutions', 'Q-2026-030', NULL, 'cl_zahra', 'accepted', 0, '2026-12-21', '2027-01-04', '', 'u_omar'),
  ('q_3', 'solutions', 'Q-2026-029', NULL, 'cl_karim', 'accepted', 0, '2026-12-06', '2026-12-20', '', 'u_omar'),
  ('q_4', 'solutions', 'Q-2026-028', 'lead_sahel-beach-rentals', NULL, 'draft', 10, '2026-12-29', '2027-01-13', '', 'u_omar'),
  ('q_5', 'solutions', 'Q-2026-027', NULL, 'cl_nile', 'rejected', 5, '2026-11-30', '2026-12-14', '', 'u_omar');

INSERT INTO quote_items (id, quote_id, position, description, qty, unit_price) VALUES
  ('qi_000z', 'q_1', 1, 'Instagram + WhatsApp auto-reply setup', 1, 28000),
  ('qi_0010', 'q_1', 2, 'Monthly support (first 3 months)', 3, 2500),
  ('qi_0011', 'q_2', 1, 'Sales system (CRM) setup', 1, 20000),
  ('qi_0012', 'q_3', 1, 'Patient booking CRM', 1, 26000),
  ('qi_0013', 'q_4', 1, 'Starter automation package', 1, 8500),
  ('qi_0014', 'q_5', 1, 'Custom automation', 1, 32000);

INSERT INTO invoices (id, unit_id, number, client_id, project_id, discount_pct, issue_date, due_date, notes, sent_at, created_by) VALUES
  ('inv_14', 'solutions', 'INV-2026-014', 'cl_roastery', 'prj_roastery', 0, '2026-12-15', '2027-01-04', '', '2026-12-15 10:06:00', 'u_omar'),
  ('inv_13', 'solutions', 'INV-2026-013', 'cl_karim', 'prj_karim_care', 0, '2026-12-06', '2026-12-20', '', '2026-12-06 10:51:00', 'u_omar'),
  ('inv_12', 'solutions', 'INV-2026-012', 'cl_zahra', 'prj_zahra', 0, '2026-12-24', '2027-01-07', '', '2026-12-24 10:08:00', 'u_omar'),
  ('inv_11', 'solutions', 'INV-2026-011', 'cl_karim', 'prj_karim', 0, '2026-12-10', '2026-12-17', '', '2026-12-10 10:27:00', 'u_omar'),
  ('inv_10', 'solutions', 'INV-2026-010', 'cl_roastery', 'prj_roastery', 0, '2026-11-20', '2026-11-27', '', '2026-11-20 10:51:00', 'u_omar'),
  ('inv_09', 'solutions', 'INV-2026-009', 'cl_nile', 'prj_nile', 0, '2026-10-01', '2026-10-08', '', '2026-10-01 10:56:00', 'u_omar'),
  ('inv_15', 'solutions', 'INV-2026-015', 'cl_karim', 'prj_karim_care', 0, '2026-12-30', '2027-01-13', '', NULL, 'u_omar');

INSERT INTO invoice_items (id, invoice_id, position, description, qty, unit_price) VALUES
  ('ii_0015', 'inv_14', 1, 'Second payment: auto-reply', 1, 15000),
  ('ii_0016', 'inv_13', 1, 'Monthly care plan', 1, 5200),
  ('ii_0017', 'inv_12', 1, 'Full sales system: 50% upfront', 1, 10000),
  ('ii_0018', 'inv_11', 1, 'Patient booking CRM: 50% upfront', 1, 13000),
  ('ii_0019', 'inv_10', 1, 'First payment: auto-reply', 1, 15000),
  ('ii_001a', 'inv_09', 1, 'Website form to WhatsApp', 1, 9000),
  ('ii_001b', 'inv_15', 1, 'Monthly care plan', 1, 5200);

INSERT INTO payments (id, unit_id, invoice_id, amount, method, paid_on, reference, created_by) VALUES
  ('pay_1', 'solutions', 'inv_14', 5000, 'instapay', '2026-12-27', 'IP-77120', 'u_omar'),
  ('pay_2', 'solutions', 'inv_12', 10000, 'bank', '2026-12-28', 'CIB-55102', 'u_omar'),
  ('pay_3', 'solutions', 'inv_11', 13000, 'bank', '2026-12-16', 'CIB-54011', 'u_omar'),
  ('pay_4', 'solutions', 'inv_10', 15000, 'vodafone_cash', '2026-11-25', 'VC-1180', 'u_omar'),
  ('pay_5', 'solutions', 'inv_09', 9000, 'cash', '2026-10-07', '', 'u_omar');

INSERT INTO number_sequences (unit_id, kind, year, last_value) VALUES
  ('solutions', 'quote', 2026, 31),
  ('solutions', 'invoice', 2026, 15);

INSERT INTO notifications (id, unit_id, kind, subject, amount, href, read_at, created_at) VALUES
  ('n_1', 'solutions', 'invoice_overdue', 'INV-2026-013', NULL, '/invoices', NULL, '2026-12-30 08:41:00'),
  ('n_2', 'solutions', 'flow_failed', 'Nile_Form_Alerts', NULL, '/projects/prj_nile', NULL, '2026-12-30 07:41:00'),
  ('n_3', 'solutions', 'quote_opened', 'Alpha Fitness Gym', NULL, '/leads/lead_alpha-fitness-gym', NULL, '2026-12-29 18:25:00'),
  ('n_4', 'solutions', 'payment_received', 'Zahra Clothing Brand', 10000, '/payments', '2026-12-28 12:57:00', '2026-12-28 12:57:00');

COMMIT;
