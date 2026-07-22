export interface ContactInfo {
  phone: string;
  alternatePhone?: string;
  email: string;
  alternateEmail?: string;
  address: string;
  postalBox: string;
  website: string;
  websiteAlternate?: string;
  facebook?: string;
  whatsapp?: string;
  googleMapLink?: string;
  googleMapEmbed?: string;
}

export interface CompanyMeta {
  title: string;
  subtitle: string;
  govLicenseNo: string;
  jitcoNo: string;
  heroBgUrl?: string;
  logoUrl?: string;
  establishedDate?: string; // added, not revealed in public
}

export interface ChairmanMessage {
  name: string;
  title: string;
  mobile?: string;
  email?: string; // added instead of mobile/phone
  dob?: string; // added, not revealed in public
  avatarUrl: string;
  salutation: string;
  paragraphs: string[];
}

export interface GuidingValue {
  id: string;
  title: string;
  description: string;
  iconName: string; // lucide icon identifier
}

export interface CodeOfEthicsItem {
  id: string;
  text: string;
}

export interface CodeOfConductItem {
  id: string;
  text: string;
}

export interface ProvinceInfo {
  id: string;
  name: string;
  city: string;
  keyWorkerTraits: string;
}

export interface JobCategory {
  id: string;
  name: string;
  roles: string[];
}

export interface RecruitedCategoryGroup {
  id: string;
  title: string;
  categories: string[];
  hidden?: boolean;
  sourcingClassification?: string;
  description?: string;
  iconName?: string;
}

export interface SubJob {
  id: string;
  jobTitle: string;
  salary: string;
  positionsMale: number;
  positionsFemale: number;
}

export interface Vacancy {
  id: string;
  title: string;
  companyName: string;
  location: string; // KSA, UAE, Qatar, Japan, etc.
  positionsMale: number;
  positionsFemale: number;
  salary: string; // e.g. "AED 1000" or "QR 1200"
  foodAllowance: string; // e.g. "Provided", "Included", "AED 200"
  duration: string; // e.g. "2 Years"
  workingHours: string; // e.g. "8 hours/day"
  workingDays: number; // e.g. 6
  recruitmentQuotaCode?: string; // e.g. "LT. No. 320373"
  active: boolean;
  requiredDocuments?: string[];
  demandLetterUrl?: string;
  termsAndConditions?: string;
  subJobs?: SubJob[];
  ageMin?: number;
  ageMax?: number;
}

export interface ClientLogo {
  id: string;
  name: string;
  logoUrl?: string;
  industry?: string;
  website?: string;
  description?: string;
}

export interface DocumentRequiredStep {
  id: string;
  title: string;
  description: string;
}

export interface SelectionStep {
  id: string;
  title: string;
  description: string;
  order: number;
}

export interface Notice {
  id: string;
  title: string;
  description: string;
  tag: string;
  color: string;
  date: string;
  imageUrl?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  shortDescription: string;
  photoUrl?: string;
  email?: string;
  phone?: string;
  dob?: string; // added, not revealed in public
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  email: string;
  contactNo: string;
  contactPersonName: string;
  contactPersonPhone: string;
  contactPersonPhotoUrl?: string;
  googleMapUrl?: string;
  createdAt?: string;
}

export interface GalleryItem {
  id: string;
  imageUrl: string;
  title: string;
  description: string;
  order?: number;
  youtubeUrl?: string;
}

export interface AppTheme {
  id: string;
  name: string;
  bgColor: string;
  textColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  cardBg: string;
  footerBg: string;
  glassClass: string;
  glowColor: string;
  gradientFrom: string;
  gradientTo: string;
}

export interface PolicySection {
  title: string;
  content: string;
}

export interface PrivacyPolicyData {
  documentId: string;
  effectiveDate: string;
  text?: string;
  sections: PolicySection[];
}

export interface TermsConditionsData {
  documentId: string;
  effectiveDate: string;
  text?: string;
  sections: PolicySection[];
}

export interface EthicalBenchmarkData {
  title: string;
  description: string;
  stats?: {
    val: string;
    label: string;
    desc: string;
    highlightColor: string;
  }[];
}

export interface SourcingProceduresData {
  title: string;
  description: string;
}

export interface WhyPartnerData {
  title: string;
  description: string;
  cards?: {
    title: string;
    description: string;
    iconName: string;
    colorType: string;
  }[];
}

export interface CsrContentData {
  title: string;
  subtitle: string;
  text?: string;
  sections?: {
    title: string;
    content: string;
  }[];
}

export interface IntroductionData {
  headline?: string;
  description?: string;
  paragraphs?: string[];
}

export interface MissionVisionData {
  missionTitle?: string;
  missionText?: string;
  visionTitle?: string;
  visionText?: string;
}

export interface OfficeHoursData {
  days?: string;
  hours?: string;
}

export interface ServiceItemData {
  id: string;
  iconName: string;
  slug: string;
  title: string;
  description: string;
  points: string[];
  color: string;
  lightColor: string;
}

export interface WorkflowStepData {
  step: string;
  title: string;
  description: string;
  iconName: string;
}

export interface ServicesSectionData {
  services?: ServiceItemData[];
  workflowSteps?: WorkflowStepData[];
}

export interface CompanyMeta {
  title: string;
  subtitle: string;
  govLicenseNo: string;
  jitcoNo: string;
  establishedDate?: string;
  logoUrl?: string;
  heroBgUrl?: string;
}

export const STATIC_COMPANY_META: CompanyMeta = {
  title: "Asia Link Services (P.) Ltd.",
  subtitle: "Nepal's Premier JITCO & GCC Licensed Recruitment Agency",
  govLicenseNo: "119/055/056",
  jitcoNo: "311",
  establishedDate: "1998-08-23"
};

export const NEPAL_PROVINCES = [
  "Sudoorpashchim Province",
  "Karnali Province",
  "Lumbini Province",
  "Gandaki Province",
  "Bagamati Province",
  "Madhesh Province",
  "Koshi Province"
];

export interface MobileAppConfig {
  android: {
    type: "file" | "link" | "none";
    fileUrl?: string;
    fileName?: string;
    linkUrl?: string;
  };
  ios: {
    type: "file" | "link" | "none";
    fileUrl?: string;
    fileName?: string;
    linkUrl?: string;
  };
}

export interface CMSData {
  contactInfo: ContactInfo;
  chairmanMessage: ChairmanMessage;
  guidingValues: GuidingValue[];
  codeOfEthics: CodeOfEthicsItem[];
  codeOfConduct: CodeOfConductItem[];
  categoryGroups: RecruitedCategoryGroup[];
  vacancies: Vacancy[];
  clients: ClientLogo[];
  selectionSteps: SelectionStep[];
  quotes: {
    trustQuote: string;
    timeMoneyQuote: string;
  };
  logoUrl?: string;
  heroBgUrl?: string;
  establishedDate?: string;
  notices?: Notice[];
  teamMembers?: TeamMember[];
  teamPhotoUrl?: string;
  gallery?: GalleryItem[];
  privacyPolicy?: PrivacyPolicyData;
  termsConditions?: TermsConditionsData;
  ethicalBenchmark?: EthicalBenchmarkData;
  sourcingProcedures?: SourcingProceduresData;
  whyPartner?: WhyPartnerData;
  csrContent?: CsrContentData;
  introduction?: IntroductionData;
  missionVision?: MissionVisionData;
  officeHours?: OfficeHoursData;
  servicesSection?: ServicesSectionData;
  profilePdfUploaded?: boolean;
  branches?: Branch[];
  maintenanceMode?: boolean;
  mobileApps?: MobileAppConfig;
}

export const INITIAL_CMS_DATA: CMSData = {
  mobileApps: {
    android: { type: "none" },
    ios: { type: "none" }
  },
  branches: [],
  maintenanceMode: false,
  contactInfo: {
    phone: "+977-1-5903260",
    alternatePhone: "+977-9851116133",
    email: "info@asialinkservices.com.np",
    alternateEmail: "jobasialink119@gmail.com",
    address: "Maharajgunj-3, Bansbari, Kathmandu, Nepal",
    postalBox: "P. O. Box No.: 21574",
    website: "www.asialinkservices.com.np",
    websiteAlternate: "www.asialinkservices.com",
    facebook: "https://www.facebook.com/asialinkservicespvtltd",
    whatsapp: "https://wa.me/9779851330547",
    googleMapLink: "https://maps.app.goo.gl/QDaaqr6mcDDeKW7W6",
    googleMapEmbed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3531.116634351631!2d85.3408442!3d27.7422132!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39eb191848fc8ac3%3A0x7d5be3143fbc88f4!2sAsia%20Link%20Services%20Pvt.Ltd!5e0!3m2!1sen!2snp!4v1718742230000!5m2!1sen!2snp"
  },
  logoUrl: "",
  heroBgUrl: "",
  establishedDate: "1998-08-23",
  quotes: {
    trustQuote: "Trust is built in honesty, and honesty is the absolute foundation of any strong, lifelong relationship.",
    timeMoneyQuote: "The greatest difference between Money and Time: Money and resources can easily be tracked and replaced, but time and the duration of our existence can never be predetermined."
  },
  chairmanMessage: {
    name: "Meelan Kattel",
    title: "Chairman",
    mobile: "+977-9851021756",
    email: "chairman@asialinkservices.com.np",
    dob: "1975-04-12",
    avatarUrl: "", // Defaults to fallback or placeholder avatar
    salutation: "Namaste & Warm Greetings from Nepal,",
    paragraphs: [
      "Asia Link Services Pvt. Ltd. was established with a singular core belief: to offer genuine, customer-focused human resource recruitment solutions from the pristine labor markets of Nepal.",
      "Backed by a highly dedicated team of industry-certified HR professionals, ultra-modern assessment facilities, and a centrally located workspace in bansbari Kathmandu, we have built a historic and trusted brand. A relentless focus on candidate quality and client satisfaction is what sets Asia Link Services apart, ensuring long-term mutual growth and shared success.",
      "We provide highly qualified, energetic, and resilient Nepalese talent to major destinations across the Gulf Countries (GCC), Malaysia, Japan, Israel, and other nations. Working hand in hand with our clients, we make certain that we fulfill demands at zero-compromise speed. I thank our prestigious clients for their unwavering trust, and I look forward to proving that this corporate profile translates into real-world operational excellence.",
    ]
  },
  guidingValues: [
    {
      id: "val-1",
      title: "Integrity",
      description: "We adopt the highest ethical standards of our industry and operate with complete transparency, accountability, and unwavering trust.",
      iconName: "Shield"
    },
    {
      id: "val-2",
      title: "Compassion",
      description: "We care deeply for our workforce, treating every candidate and employer candidate with equal dignity, respect, and human-centric policies.",
      iconName: "Heart"
    },
    {
      id: "val-3",
      title: "Realization",
      description: "We are guided by fact-based reality, remaining deeply self-aware, and transforming every feedback cycle or failure into powerful learning.",
      iconName: "Eye"
    },
    {
      id: "val-4",
      title: "Excellence",
      description: "We always deliver what is promised, seeking absolute perfection in custom training, candidate testing, and deployment compliance.",
      iconName: "Award"
    },
    {
      id: "val-5",
      title: "Collaboration",
      description: "We believe in unified teamwork, enabling recruiters, training centers, and embassies to share expertise and skills to accelerate timelines.",
      iconName: "Users"
    }
  ],
  codeOfEthics: [
    { id: "e-1", text: "No Conflict of Interest inside any recruitment stages" },
    { id: "e-2", text: "Complete Security, Confidentiality & Privacy for candidates and partners" },
    { id: "e-3", text: "Zero tolerance for discrimination based on gender, tribe, or status" },
    { id: "e-4", text: "Strict Protection of candidate and corporate Intellectual Property" },
    { id: "e-5", text: "Anti-Bribery and strict Zero-Corruption standards during agent licensing" },
    { id: "e-6", text: "Fair Business and honest Advertising & Promotion practices" },
    { id: "e-7", text: "Freely Chosen Employment - absolutely zero forced labor" },
    { id: "e-8", text: "Vigorous compliance against any form of Human Trafficking or wage-slavery" },
    { id: "e-9", text: "Strict code of No Child Labor (minimum age strictly 18+)" },
    { id: "e-10", text: "Uncompromising Accuracy and Retention of Business Records and contracts" },
    { id: "e-11", text: "Total Compliance with Nepalese Laws, JITCO standards, and host countries" }
  ],
  codeOfConduct: [
    { id: "c-1", text: "Professionalism and Objectivity at every touchpoint" },
    { id: "c-2", text: "Full Disclosure of recruitment terms, contracts, and workplace conditions beforehand" },
    { id: "c-3", text: "RBA Code of Conduct compliance for fair and ethical treatment of immigrant labor" },
    { id: "c-4", text: "Commitment to invest at least 10% of our annual profit margins directly into local CSR (Corporate Social Responsibility)" },
    { id: "c-5", text: "Allocating 10% of corporate budgets annually for employee training, refreshment, and worker safety workshops" }
  ],
  categoryGroups: [
    {
      id: "g-9",
      title: "Building Maintenance & Construction",
      categories: ["Electricians & Assistants", "Plumbers & Pipe Fitters", "Electric & Gas Welders", "Steel Fixers & Foremen", "Carpenters (Finishing & Shuttering)", "Electronic Technicians", "Spray wall Painters", "Scaffolders & Riggers", "Mason (Tile, Brick, Marble, Concrete)"]
    },
    {
      id: "g-7",
      title: "Engineering & Technical",
      categories: ["Electrical Engineers", "Mechanical Engineers", "Electronic Engineers", "Civil Engineers", "HVAC Engineers", "HVAC Foreman & Supervisors"]
    },
    {
      id: "g-4",
      title: "Security Sector Group",
      categories: ["Security Officers & Duty Captains", "Security Supervisors", "Ex-British Gurkha Army Officers", "Ex-Indian Gurkha Army Officers", "Ex-Nepalese Army & Police", "Civil Security Guards", "Corporate Bodyguards", "Night Watchmen"]
    },
    {
      id: "g-1",
      title: "Hotel & Catering Staff",
      categories: ["Manager and Asst. Manager", "Public Relation Officer", "Restaurant Captain", "Continental, Chinese, Indian & Arabic Cooks", "Asst. Cooks & Stewards", "Waiters & Fast Food Crews", "Food and Beverage Controller", "Bakers & Barman", "Kitchen Helpers", "Laundrymen & Housekeepers", "Janitors & Dishwashers"]
    },
    {
      id: "g-6",
      title: "Heavy Equipment, Vehicle & Auto Mechanic",
      categories: ["Light Vehicle Drivers (Car/Van/Bus)", "Heavy Duty Auto Mechanics", "Diesel Mechanics & Wireless Techs", "Truck/Lorry/Trailer Drivers", "Forklift & Crane Operators", "Excavator/Dozer/Backhoe Operators", "Road Roller & Grader Operators", "Painters & Denters"]
    },
    {
      id: "g-2",
      title: "Office & Executives",
      categories: ["Office Manager / HR Admin", "Marketing & Sales Manager", "Chartered Accountants & Cashiers", "Executive Secretaries", "Storekeepers & Purchasers", "Data Entry Operators", "Office Boys & Courier Clerks", "Receptionists"]
    },
    {
      id: "g-5",
      title: "Supermarket & Retail",
      categories: ["Store Salesmen", "Merchandisers & Shelf Planners", "Check-out Cashiers", "Retail Stockers", "Trolley Boys", "Commercial Cleaners"]
    },
    {
      id: "g-3",
      title: "Information Technology",
      categories: ["Computer Engineers", "System Administrators", "Software Engineers & Coders", "Systems Analysts", "Network Administrators", "IT Technicians & Data Operators", "Database Administrators"]
    },
    {
      id: "g-8",
      title: "Hospital & Medical Staff",
      categories: ["Specialist Doctors (Gynecology, Surgeon, Urology)", "General Physicians (MD)", "Nursing Staff (ICU, Surgery, OT) - Diploma", "Midwifery & Ward Nurse - Diploma", "Lab Technicians", "X-ray Technicians", "Asst. Nursing Cleaners"]
    },
    {
      id: "g-10",
      title: "Garments, Manufacturing & Farming",
      categories: ["Tailoring Masters & Cutting Leads", "Checkers & Tailors", "Industrial Machine Operators", "Landscape Architects & Gardeners", "Greenhouse/Farming Supervisors"]
    }
  ],
  vacancies: [],
  clients: [],
  selectionSteps: [
    { id: "sel-1", title: "Pre-Labor Approval", description: "The Department of Foreign Employment in Nepal reviews authentic demand papers to rule out spoofing or unauthorized commissions.", order: 1 },
    { id: "sel-2", title: "Advertisement & Sourcing", description: "Job demands are published in state newspapers and registered directories to attract organic local talent nationwide.", order: 2 },
    { id: "sel-3", title: "Candidate Screening & Trade-Tests", description: "Candidates run through thorough evaluations and live operational tests at AKH Training Academy Nepal.", order: 3 },
    { id: "sel-4", title: "Employer Interviews", description: "Clients hold direct physical assessments, team trials, or interactive videoconferences to hand-select the candidates.", order: 4 },
    { id: "sel-5", title: "Medical Checkup", description: "Shortlisted candidates undergo full health examinations at government-approved and GAMCA-certified medical centers.", order: 5 },
    { id: "sel-6", title: "Embassy Visa Processing", description: "We run documents, biometric scans, and visa application sheets through the target country's embassy directly.", order: 6 },
    { id: "sel-7", title: "Compulsory Orientation Class", description: "Government-certified instruction on host laws, currency, airport processes, road safety, and social custom tolerances.", order: 7 },
    { id: "sel-8", title: "Final Labor Approval", description: "Final clearance issued by the Nepal Department of Foreign Employment, certifying insurance and candidate health registrations.", order: 8 },
    { id: "sel-9", title: "Airport Assistance & Deployment", description: "Candidates receive pre-flight guidelines and hand-offs at Tribhuvan International Airport (TIA) to finalize safe arrival in the host state.", order: 9 }
  ],
  notices: [],
  teamMembers: [],
  teamPhotoUrl: "",
  gallery: [],
  privacyPolicy: {
    documentId: "AL-POL-2026-04",
    effectiveDate: "June 16, 2026",
    text: "1. Corporate Commitment\nAsia Link Services (P.) Ltd. is committed to protecting the privacy and personal credentials of all recruit candidates, employer representatives, and website visitors. We ensure complete compliance with international human rights requirements and local laws of Nepal relating to personal data governance and privacy.\n\n2. Personal Data We Collect\nFor international worker placement processing, we collect verified biometric stats, qualification records, passport details, medical reports, telephone contacts, and email coordinates. We only operate with legitimate information submitted voluntarily.\n\n3. Ethical Sourcing & Data Disclosure\nYour data is exclusively shared with licensed employers, diplomatic embassies, and administrative labor divisions of governments (e.g., Nepal DOFE). We absolute guarantee zero metadata renting or commercial monetization policies.\n\n4. System Security Architecture\nAll profile data is encrypted at rest and in transit. We implement enterprise firewalls and secure administrative controls to block unauthorized credential harvesting.\n\n5. Candidate Rights & Access\nUnder RBA Sourcing guidelines, all Nepalese candidates hold absolute rights of data correction, retrieval, and voluntary deletion. You can contact our legal counsel Mr. Nilam Gautam at jobasialink119@gmail.com at any moment.",
    sections: [
      {
        title: "1. Corporate Commitment",
        content: "Asia Link Services (P.) Ltd. is committed to protecting the privacy and personal credentials of all recruit candidates, employer representatives, and website visitors. We ensure complete compliance with international human rights requirements and local laws of Nepal relating to personal data governance and privacy."
      },
      {
        title: "2. Personal Data We Collect",
        content: "For international worker placement processing, we collect verified biometric stats, qualification records, passport details, medical reports, telephone contacts, and email coordinates. We only operate with legitimate information submitted voluntarily."
      },
      {
        title: "3. Ethical Sourcing & Data Disclosure",
        content: "Your data is exclusively shared with licensed employers, diplomatic embassies, and administrative labor divisions of governments (e.g., Nepal DOFE). We absolute guarantee zero metadata renting or commercial monetization policies."
      },
      {
        title: "4. System Security Architecture",
        content: "All profile data is encrypted at rest and in transit. We implement enterprise firewalls and secure administrative controls to block unauthorized credential harvesting."
      },
      {
        title: "5. Candidate Rights & Access",
        content: "Under RBA Sourcing guidelines, all Nepalese candidates hold absolute rights of data correction, retrieval, and voluntary deletion. You can contact our legal counsel Mr. Nilam Gautam at jobasialink119@gmail.com at any moment."
      }
    ]
  },
  termsConditions: {
    documentId: "AL-TOS-2026-09",
    effectiveDate: "June 16, 2026",
    text: "1. Ethical Sourcing Policy (RBA Compliance)\nAsia Link Services maintains an uncompromising ethical recruitment covenant. We operate a compliant placement standard for all recruitment pipelines. Candidates are processed based strictly on verified capacity and qualified trade credentials.\n\n2. Legitimacy of Sourced Claims\nAll foreign employment demand documents displayed are verified and licensed under government registries (e.g. Nepal Department of Foreign Employment, license 119/055/056). Users are advised to double-check LT Numbers on DOFE official portals.\n\n3. Sourcing and Training Assurances\nCandidates placed under certified training lines (e.g. through AKH Training Academy Nepal) carry certified trade-credentials. The agency reserves full authority over screening standards to verify eligibility.\n\n4. Bilateral Agreements\nThe relationship between global employer agencies and Asia Link Services is strictly governed by the official Power of Attorney and Inter-Party Agreement documents endorsed by Chamber of Commerce bodies.\n\n5. Local Jurisdictional Scope\nThese terms are exclusively interpreted under the courts of Kathmandu, Nepal, and matching destination treaty clauses of Middle Eastern state-laws, Japan JITCO rules, or similar sovereign authorities.",
    sections: [
      {
        title: "1. Ethical Sourcing Policy (RBA Compliance)",
        content: "Asia Link Services maintains an uncompromising ethical recruitment covenant. We operate a compliant placement standard for all recruitment pipelines. Candidates are processed based strictly on verified capacity and qualified trade credentials."
      },
      {
        title: "2. Legitimacy of Sourced Claims",
        content: "All foreign employment demand documents displayed are verified and licensed under government registries (e.g. Nepal Department of Foreign Employment, license 119/055/056). Users are advised to double-check LT Numbers on DOFE official portals."
      },
      {
        title: "3. Sourcing and Training Assurances",
        content: "Candidates placed under certified training lines (e.g. through AKH Training Academy Nepal) carry certified trade-credentials. The agency reserves full authority over screening standards to verify eligibility."
      },
      {
        title: "4. Bilateral Agreements",
        content: "The relationship between global employer agencies and Asia Link Services is strictly governed by the official Power of Attorney and Inter-Party Agreement documents endorsed by Chamber of Commerce bodies."
      },
      {
        title: "5. Local Jurisdictional Scope",
        content: "These terms are exclusively interpreted under the courts of Kathmandu, Nepal, and matching destination treaty clauses of Middle Eastern state-laws, Japan JITCO rules, or similar sovereign authorities."
      }
    ]
  }
};

export const PRESET_THEMES: AppTheme[] = [
  {
    id: "dark",
    name: "Asia Link Cosmic Dark",
    bgColor: "bg-slate-950",
    textColor: "text-slate-100",
    primaryColor: "text-red-500 bg-red-500/10 border-red-500/20",
    secondaryColor: "text-sky-400 bg-sky-400/10 border-sky-400/20",
    accentColor: "from-red-500 to-sky-400",
    cardBg: "bg-slate-900/40 border-slate-800/80 backdrop-blur-md",
    footerBg: "bg-[#03050b]",
    glassClass: "backdrop-blur-xl bg-slate-950/40 border border-white/5",
    glowColor: "rgba(14, 165, 233, 0.15)",
    gradientFrom: "bg-gradient-to-r from-red-500 to-sky-400",
    gradientTo: "from-red-500 to-sky-400"
  },
  {
    id: "light",
    name: "Asia Link Premium Light",
    bgColor: "bg-slate-50",
    textColor: "text-slate-800",
    primaryColor: "text-red-600 bg-red-600/10 border-red-200",
    secondaryColor: "text-sky-600 bg-sky-600/10 border-sky-200",
    accentColor: "from-red-600 to-sky-600",
    cardBg: "bg-white/95 border-slate-200/90 shadow-sm",
    footerBg: "bg-slate-100",
    glassClass: "backdrop-blur-xl bg-white/70 border border-slate-200/50 shadow-sm",
    glowColor: "rgba(14, 165, 233, 0.12)",
    gradientFrom: "bg-gradient-to-r from-red-600 to-sky-500",
    gradientTo: "from-red-600 to-sky-500"
  }
];

export function getMinMaxSalary(vacancy: any): string {
  if (!vacancy) return "";
  
  // Collect all salary strings to parse
  let salaryStrings: string[] = [];
  if (vacancy.subJobs && vacancy.subJobs.length > 0) {
    salaryStrings = vacancy.subJobs.map((sj: any) => sj.salary).filter(Boolean);
  } else if (vacancy.salary) {
    salaryStrings = vacancy.salary.split("/").map((s: string) => s.trim()).filter(Boolean);
  }
  
  if (salaryStrings.length === 0) {
    return vacancy.salary || "Negotiable";
  }
  
  const parsedSalaries: { value: number; original: string; currency: string }[] = [];
  
  salaryStrings.forEach(str => {
    const normalized = str.replace(/,/g, "");
    const match = normalized.match(/\d+(\.\d+)?/);
    if (match) {
      const value = parseFloat(match[0]);
      const currency = str.replace(match[0], "").replace(/,/g, "").trim();
      parsedSalaries.push({ value, original: str, currency });
    } else {
      parsedSalaries.push({ value: 0, original: str, currency: "" });
    }
  });

  const validSalaries = parsedSalaries.filter(p => p.value > 0);
  if (validSalaries.length === 0) {
    return salaryStrings.join(" / ");
  }
  
  if (validSalaries.length === 1) {
    return validSalaries[0].original;
  }
  
  validSalaries.sort((a, b) => a.value - b.value);
  const min = validSalaries[0];
  const max = validSalaries[validSalaries.length - 1];
  
  if (min.value === max.value) {
    return min.original;
  }
  
  if (min.currency === max.currency && min.currency) {
    const isPrefix = /^[A-Za-z\s]+$/.test(min.original.trim().split(/\d+/)[0] || "");
    if (isPrefix) {
      return `${min.currency} ${min.value} - ${max.value}`;
    } else {
      return `${min.value} - ${max.value} ${min.currency}`;
    }
  }
  
  return `${min.original} - ${max.original}`;
}

export function formatContractValidity(duration: string): string {
  if (!duration) return "";
  if (duration.toLowerCase().includes("year/years")) {
    return duration;
  }
  const match = duration.match(/\d+/);
  if (match) {
    const years = match[0];
    return `${years} Year/Years`;
  }
  return duration;
}

