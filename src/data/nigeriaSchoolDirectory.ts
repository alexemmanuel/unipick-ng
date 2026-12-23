import { GeopoliticalZone, InstitutionCategory, InstitutionType } from '../types/university';

export interface NigerianSchoolEntry {
  name: string;
  shortName: string;
  ownership: InstitutionType;
  category: InstitutionCategory;
  state: string;
  zone: GeopoliticalZone;
  defaultInternalFloor: number;
}

/**
 * Curated identity directory of additional accredited Nigerian universities,
 * polytechnics, and colleges of education so candidates can auto-fill official
 * school details without fabricated fee or cut-off numbers.
 */
export const NIGERIA_SCHOOL_DIRECTORY: NigerianSchoolEntry[] = [
  // --- Federal Universities ---
  { name: 'Federal University of Technology, Owerri', shortName: 'FUTO', ownership: 'Federal', category: 'University', state: 'Imo', zone: 'South-East', defaultInternalFloor: 160 },
  { name: 'Federal University of Agriculture, Abeokuta', shortName: 'FUNAAB', ownership: 'Federal', category: 'University', state: 'Ogun', zone: 'South-West', defaultInternalFloor: 160 },
  { name: 'Abubakar Tafawa Balewa University, Bauchi', shortName: 'ATBU', ownership: 'Federal', category: 'University', state: 'Bauchi', zone: 'North-East', defaultInternalFloor: 160 },
  { name: 'Federal University, Oye-Ekiti', shortName: 'FUOYE', ownership: 'Federal', category: 'University', state: 'Ekiti', zone: 'South-West', defaultInternalFloor: 160 },
  { name: 'Federal University, Lokoja', shortName: 'FULOKOJA', ownership: 'Federal', category: 'University', state: 'Kogi', zone: 'North-Central', defaultInternalFloor: 160 },
  { name: 'Federal University, Lafia', shortName: 'FULAFIA', ownership: 'Federal', category: 'University', state: 'Nasarawa', zone: 'North-Central', defaultInternalFloor: 170 },
  { name: 'Federal University, Dutsin-Ma', shortName: 'FUDMA', ownership: 'Federal', category: 'University', state: 'Katsina', zone: 'North-West', defaultInternalFloor: 150 },
  { name: 'Federal University, Dutse', shortName: 'FUD', ownership: 'Federal', category: 'University', state: 'Jigawa', zone: 'North-West', defaultInternalFloor: 150 },
  { name: 'Federal University, Kashere', shortName: 'FUKASHERE', ownership: 'Federal', category: 'University', state: 'Gombe', zone: 'North-East', defaultInternalFloor: 150 },
  { name: 'Federal University, Wukari', shortName: 'FUWUKARI', ownership: 'Federal', category: 'University', state: 'Taraba', zone: 'North-East', defaultInternalFloor: 160 },
  { name: 'Federal University, Otuoke', shortName: 'FUOTUOKE', ownership: 'Federal', category: 'University', state: 'Bayelsa', zone: 'South-South', defaultInternalFloor: 150 },
  { name: 'Federal University, Birnin Kebbi', shortName: 'FUBK', ownership: 'Federal', category: 'University', state: 'Kebbi', zone: 'North-West', defaultInternalFloor: 150 },
  { name: 'Federal University, Gusau', shortName: 'FUGUS', ownership: 'Federal', category: 'University', state: 'Zamfara', zone: 'North-West', defaultInternalFloor: 150 },
  { name: 'Federal University, Gashua', shortName: 'FUGASHUA', ownership: 'Federal', category: 'University', state: 'Yobe', zone: 'North-East', defaultInternalFloor: 150 },
  { name: 'Alex Ekwueme Federal University, Ndufu-Alike', shortName: 'AE-FUNAI', ownership: 'Federal', category: 'University', state: 'Ebonyi', zone: 'South-East', defaultInternalFloor: 150 },
  { name: 'University of Uyo', shortName: 'UNIUYO', ownership: 'Federal', category: 'University', state: 'Akwa Ibom', zone: 'South-South', defaultInternalFloor: 160 },
  { name: 'Federal University of Petroleum Resources, Effurun', shortName: 'FUPRE', ownership: 'Federal', category: 'University', state: 'Delta', zone: 'South-South', defaultInternalFloor: 170 },
  { name: 'Joseph Sarwuan Tarka University, Makurdi', shortName: 'JOSTUM', ownership: 'Federal', category: 'University', state: 'Benue', zone: 'North-Central', defaultInternalFloor: 150 },
  { name: 'Michael Okpara University of Agriculture, Umudike', shortName: 'MOUAU', ownership: 'Federal', category: 'University', state: 'Abia', zone: 'South-East', defaultInternalFloor: 160 },
  { name: 'Modibbo Adama University, Yola', shortName: 'MAU', ownership: 'Federal', category: 'University', state: 'Adamawa', zone: 'North-East', defaultInternalFloor: 160 },
  { name: 'Nigerian Defence Academy, Kaduna', shortName: 'NDA', ownership: 'Federal', category: 'University', state: 'Kaduna', zone: 'North-West', defaultInternalFloor: 180 },
  { name: 'Air Force Institute of Technology, Kaduna', shortName: 'AFIT', ownership: 'Federal', category: 'University', state: 'Kaduna', zone: 'North-West', defaultInternalFloor: 180 },
  { name: 'Nigeria Maritime University, Okerenkoko', shortName: 'NMU', ownership: 'Federal', category: 'University', state: 'Delta', zone: 'South-South', defaultInternalFloor: 150 },
  { name: 'Federal University of Health Sciences, Otukpo', shortName: 'FUHSO', ownership: 'Federal', category: 'University', state: 'Benue', zone: 'North-Central', defaultInternalFloor: 180 },
  { name: 'Federal University of Health Sciences, Azare', shortName: 'FUHSA', ownership: 'Federal', category: 'University', state: 'Bauchi', zone: 'North-East', defaultInternalFloor: 180 },
  { name: 'Federal University of Health Sciences, Ila-Orangun', shortName: 'FUHSI', ownership: 'Federal', category: 'University', state: 'Osun', zone: 'South-West', defaultInternalFloor: 180 },

  // --- State Universities ---
  { name: 'Lagos State University of Science and Technology', shortName: 'LASUSTECH', ownership: 'State', category: 'University', state: 'Lagos', zone: 'South-West', defaultInternalFloor: 180 },
  { name: 'Lagos State University of Education', shortName: 'LASUED', ownership: 'State', category: 'University', state: 'Lagos', zone: 'South-West', defaultInternalFloor: 170 },
  { name: 'Adekunle Ajasin University, Akungba-Akoko', shortName: 'AAUA', ownership: 'State', category: 'University', state: 'Ondo', zone: 'South-West', defaultInternalFloor: 160 },
  { name: 'Olusegun Agagu University of Science and Technology', shortName: 'OAUSTECH', ownership: 'State', category: 'University', state: 'Ondo', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Osun State University, Osogbo', shortName: 'UNIOSUN', ownership: 'State', category: 'University', state: 'Osun', zone: 'South-West', defaultInternalFloor: 160 },
  { name: 'Tai Solarin University of Education', shortName: 'TASUED', ownership: 'State', category: 'University', state: 'Ogun', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'First Technical University, Ibadan', shortName: 'Tech-U', ownership: 'State', category: 'University', state: 'Oyo', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Ambrose Alli University, Ekpoma', shortName: 'AAU', ownership: 'State', category: 'University', state: 'Edo', zone: 'South-South', defaultInternalFloor: 160 },
  { name: 'Edo State University, Uzairue', shortName: 'EDSU', ownership: 'State', category: 'University', state: 'Edo', zone: 'South-South', defaultInternalFloor: 160 },
  { name: 'Akwa Ibom State University', shortName: 'AKSU', ownership: 'State', category: 'University', state: 'Akwa Ibom', zone: 'South-South', defaultInternalFloor: 150 },
  { name: 'Cross River University of Technology', shortName: 'UNICROSS', ownership: 'State', category: 'University', state: 'Cross River', zone: 'South-South', defaultInternalFloor: 150 },
  { name: 'Niger Delta University, Wilberforce Island', shortName: 'NDU', ownership: 'State', category: 'University', state: 'Bayelsa', zone: 'South-South', defaultInternalFloor: 150 },
  { name: 'Ignatius Ajuru University of Education', shortName: 'IAUE', ownership: 'State', category: 'University', state: 'Rivers', zone: 'South-South', defaultInternalFloor: 150 },
  { name: 'Chukwuemeka Odumegwu Ojukwu University', shortName: 'COOU', ownership: 'State', category: 'University', state: 'Anambra', zone: 'South-East', defaultInternalFloor: 150 },
  { name: 'Ebonyi State University, Abakaliki', shortName: 'EBSU', ownership: 'State', category: 'University', state: 'Ebonyi', zone: 'South-East', defaultInternalFloor: 150 },
  { name: 'Enugu State University of Medical and Applied Sciences', shortName: 'SUMAS', ownership: 'State', category: 'University', state: 'Enugu', zone: 'South-East', defaultInternalFloor: 160 },
  { name: 'Benue State University, Makurdi', shortName: 'BSU', ownership: 'State', category: 'University', state: 'Benue', zone: 'North-Central', defaultInternalFloor: 160 },
  { name: 'Kwara State University, Malete', shortName: 'KWASU', ownership: 'State', category: 'University', state: 'Kwara', zone: 'North-Central', defaultInternalFloor: 160 },
  { name: 'Nasarawa State University, Keffi', shortName: 'NSUK', ownership: 'State', category: 'University', state: 'Nasarawa', zone: 'North-Central', defaultInternalFloor: 160 },
  { name: 'Ibrahim Badamasi Babangida University, Lapai', shortName: 'IBBU', ownership: 'State', category: 'University', state: 'Niger', zone: 'North-Central', defaultInternalFloor: 150 },
  { name: 'Plateau State University, Bokkos', shortName: 'PLASU', ownership: 'State', category: 'University', state: 'Plateau', zone: 'North-Central', defaultInternalFloor: 160 },
  { name: 'Confluence University of Science and Technology', shortName: 'CUSTECH', ownership: 'State', category: 'University', state: 'Kogi', zone: 'North-Central', defaultInternalFloor: 150 },
  { name: 'Kano University of Science and Technology, Wudil', shortName: 'ADUSTECH', ownership: 'State', category: 'University', state: 'Kano', zone: 'North-West', defaultInternalFloor: 150 },
  { name: 'Yusuf Maitama Sule University, Kano', shortName: 'YUMSUK', ownership: 'State', category: 'University', state: 'Kano', zone: 'North-West', defaultInternalFloor: 160 },
  { name: 'Umaru Musa Yaradua University, Katsina', shortName: 'UMYU', ownership: 'State', category: 'University', state: 'Katsina', zone: 'North-West', defaultInternalFloor: 160 },
  { name: 'Sokoto State University', shortName: 'SSU', ownership: 'State', category: 'University', state: 'Sokoto', zone: 'North-West', defaultInternalFloor: 150 },
  { name: 'Gombe State University', shortName: 'GSU', ownership: 'State', category: 'University', state: 'Gombe', zone: 'North-East', defaultInternalFloor: 150 },
  { name: 'Taraba State University, Jalingo', shortName: 'TSU', ownership: 'State', category: 'University', state: 'Taraba', zone: 'North-East', defaultInternalFloor: 150 },
  { name: 'Adamawa State University, Mubi', shortName: 'ADSU', ownership: 'State', category: 'University', state: 'Adamawa', zone: 'North-East', defaultInternalFloor: 150 },
  { name: 'Bauchi State University, Gadau', shortName: 'BASUG', ownership: 'State', category: 'University', state: 'Bauchi', zone: 'North-East', defaultInternalFloor: 150 },
  { name: 'Borno State University, Maiduguri', shortName: 'BOSU', ownership: 'State', category: 'University', state: 'Borno', zone: 'North-East', defaultInternalFloor: 150 },
  { name: 'Yobe State University, Damaturu', shortName: 'YSU', ownership: 'State', category: 'University', state: 'Yobe', zone: 'North-East', defaultInternalFloor: 150 },

  // --- Private Universities ---
  { name: 'Achievers University, Owo', shortName: 'AUO', ownership: 'Private', category: 'University', state: 'Ondo', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Bowen University, Iwo', shortName: 'BOWEN', ownership: 'Private', category: 'University', state: 'Osun', zone: 'South-West', defaultInternalFloor: 160 },
  { name: 'Redeemers University, Ede', shortName: 'RUN', ownership: 'Private', category: 'University', state: 'Osun', zone: 'South-West', defaultInternalFloor: 160 },
  { name: 'Bells University of Technology, Ota', shortName: 'BELLS', ownership: 'Private', category: 'University', state: 'Ogun', zone: 'South-West', defaultInternalFloor: 160 },
  { name: 'Lead City University, Ibadan', shortName: 'LCU', ownership: 'Private', category: 'University', state: 'Oyo', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Ajayi Crowther University, Oyo', shortName: 'ACU', ownership: 'Private', category: 'University', state: 'Oyo', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Baze University, Abuja', shortName: 'BAZE', ownership: 'Private', category: 'University', state: 'FCT Abuja', zone: 'North-Central', defaultInternalFloor: 160 },
  { name: 'Veritas University, Abuja', shortName: 'VERITAS', ownership: 'Private', category: 'University', state: 'FCT Abuja', zone: 'North-Central', defaultInternalFloor: 160 },
  { name: 'American University of Nigeria, Yola', shortName: 'AUN', ownership: 'Private', category: 'University', state: 'Adamawa', zone: 'North-East', defaultInternalFloor: 150 },
  { name: 'Igbinedion University, Okada', shortName: 'IUO', ownership: 'Private', category: 'University', state: 'Edo', zone: 'South-South', defaultInternalFloor: 150 },
  { name: 'Benson Idahosa University, Benin City', shortName: 'BIU', ownership: 'Private', category: 'University', state: 'Edo', zone: 'South-South', defaultInternalFloor: 150 },
  { name: 'Madonna University, Okija', shortName: 'MADONNA', ownership: 'Private', category: 'University', state: 'Anambra', zone: 'South-East', defaultInternalFloor: 150 },
  { name: 'Godfrey Okoye University, Enugu', shortName: 'GOUNI', ownership: 'Private', category: 'University', state: 'Enugu', zone: 'South-East', defaultInternalFloor: 150 },
  { name: 'Caleb University, Imota', shortName: 'CALEB', ownership: 'Private', category: 'University', state: 'Lagos', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Crawford University, Igbesa', shortName: 'CRAWFORD', ownership: 'Private', category: 'University', state: 'Ogun', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Al-Hikmah University, Ilorin', shortName: 'AL-HIKMAH', ownership: 'Private', category: 'University', state: 'Kwara', zone: 'North-Central', defaultInternalFloor: 150 },
  { name: 'Adeleke University, Ede', shortName: 'ADELEKE', ownership: 'Private', category: 'University', state: 'Osun', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Mountain Top University, Prayer City', shortName: 'MTU', ownership: 'Private', category: 'University', state: 'Ogun', zone: 'South-West', defaultInternalFloor: 160 },
  { name: 'Chrisland University, Abeokuta', shortName: 'CLU', ownership: 'Private', category: 'University', state: 'Ogun', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Thomas Adewumi University, Oko', shortName: 'TAU', ownership: 'Private', category: 'University', state: 'Kwara', zone: 'North-Central', defaultInternalFloor: 150 },
  { name: 'Elizade University, Ilara-Mokin', shortName: 'EU', ownership: 'Private', category: 'University', state: 'Ondo', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Bingham University, Karu', shortName: 'BINGHAM', ownership: 'Private', category: 'University', state: 'Nasarawa', zone: 'North-Central', defaultInternalFloor: 160 },
  { name: 'Topfaith University, Mkpatak', shortName: 'TOPFAITH', ownership: 'Private', category: 'University', state: 'Akwa Ibom', zone: 'South-South', defaultInternalFloor: 150 },
  { name: 'Miva Open University, Abuja', shortName: 'MIVA', ownership: 'Private', category: 'University', state: 'FCT Abuja', zone: 'North-Central', defaultInternalFloor: 150 },

  // --- Polytechnics & COEs ---
  { name: 'Federal Polytechnic, Nekede', shortName: 'FPNO', ownership: 'Federal', category: 'Polytechnic', state: 'Imo', zone: 'South-East', defaultInternalFloor: 120 },
  { name: 'Federal Polytechnic, Ede', shortName: 'FEDPOLYEDE', ownership: 'Federal', category: 'Polytechnic', state: 'Osun', zone: 'South-West', defaultInternalFloor: 120 },
  { name: 'Federal Polytechnic, Ado-Ekiti', shortName: 'FEDPOLYADO', ownership: 'Federal', category: 'Polytechnic', state: 'Ekiti', zone: 'South-West', defaultInternalFloor: 120 },
  { name: 'Federal Polytechnic, Offa', shortName: 'OFFAPOLY', ownership: 'Federal', category: 'Polytechnic', state: 'Kwara', zone: 'North-Central', defaultInternalFloor: 120 },
  { name: 'Federal Polytechnic, Nasarawa', shortName: 'FPN', ownership: 'Federal', category: 'Polytechnic', state: 'Nasarawa', zone: 'North-Central', defaultInternalFloor: 120 },
  { name: 'Federal Polytechnic, Bauchi', shortName: 'FPTB', ownership: 'Federal', category: 'Polytechnic', state: 'Bauchi', zone: 'North-East', defaultInternalFloor: 100 },
  { name: 'Federal Polytechnic, Oko', shortName: 'OKOPOLY', ownership: 'Federal', category: 'Polytechnic', state: 'Anambra', zone: 'South-East', defaultInternalFloor: 120 },
  { name: 'The Polytechnic, Ibadan', shortName: 'POLYIBADAN', ownership: 'State', category: 'Polytechnic', state: 'Oyo', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Moshood Abiola Polytechnic, Abeokuta', shortName: 'MAPOLY', ownership: 'State', category: 'Polytechnic', state: 'Ogun', zone: 'South-West', defaultInternalFloor: 120 },
  { name: 'Institute of Management and Technology, Enugu', shortName: 'IMT', ownership: 'State', category: 'Polytechnic', state: 'Enugu', zone: 'South-East', defaultInternalFloor: 120 },
  { name: 'Delta State Polytechnic, Ozoro', shortName: 'DSPG', ownership: 'State', category: 'Polytechnic', state: 'Delta', zone: 'South-South', defaultInternalFloor: 100 },
  { name: 'Federal College of Education, Zaria', shortName: 'FCE Zaria', ownership: 'Federal', category: 'COE', state: 'Kaduna', zone: 'North-West', defaultInternalFloor: 100 },
  { name: 'Federal College of Education, Abeokuta', shortName: 'FCE Abeokuta', ownership: 'Federal', category: 'COE', state: 'Ogun', zone: 'South-West', defaultInternalFloor: 100 },
  { name: 'Adeyemi Federal University of Education, Ondo', shortName: 'AFUED', ownership: 'Federal', category: 'COE', state: 'Ondo', zone: 'South-West', defaultInternalFloor: 150 },
  { name: 'Federal College of Education, Kano', shortName: 'FCE Kano', ownership: 'Federal', category: 'COE', state: 'Kano', zone: 'North-West', defaultInternalFloor: 100 },
];
