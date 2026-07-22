import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ShieldCheck, Phone, Mail, Info, Users, Briefcase, 
  MapPin, Landmark, ArrowRight, Shield, Award, CheckCircle2, 
  FileCheck, HelpCircle, MessageSquare, Menu, X, Sparkles, 
  Lock, BookOpen, UserCheck, PlaneTakeoff, Heart, Globe, Upload,
  Sun, Moon, ArrowUp, ChevronDown, Search, Image, Eye, Calendar, Check,
  Link, Facebook, Twitter, MessageCircle, Share2, TrendingUp, Layers, ShieldAlert,
  Smartphone, Play, Apple
} from "lucide-react";

// Types & Defaults
import { CMSData, AppTheme, Vacancy, INITIAL_CMS_DATA, PRESET_THEMES, STATIC_COMPANY_META, NEPAL_PROVINCES, getMinMaxSalary, formatContractValidity } from "./types";

// Components
import HeroSection from "./components/HeroSection";
import CelebrationSection from "./components/CelebrationSection";
import CategoriesView from "./components/CategoriesView";
import OrgChart from "./components/OrgChart";
import CompanyProfileView from "./components/CompanyProfileView";
import ContactView from "./components/ContactView";
import NoticesView from "./components/NoticesView";
import { WhyPartnerWithUs } from "./components/WhyPartnerWithUs";
import { ServicesView } from "./components/ServicesView";
import GalleryView from "./components/GalleryView";

// Lazy load massive components to drastically optimize initial site loading performance
const AdminPanel = React.lazy(() => import("./components/AdminPanel"));
const DemandDetailPage = React.lazy(() => import("./components/DemandDetailPage"));

// No static logo import needed (loaded dynamically from database)

export const generateSlug = (text: string | undefined | null): string => {
  if (!text || typeof text !== "string") return "";
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
};

// Number increasing animation component for stats
function AnimatedCounter({ value, highlightColor }: { value: string; highlightColor: string }) {
  const [count, setCount] = useState(0);
  const elementRef = React.useRef<HTMLSpanElement>(null);

  const numericPart = parseInt(value.replace(/[^0-9]/g, ""), 10) || 0;
  const suffix = value.replace(/[0-9]/g, "");

  useEffect(() => {
    let observer: IntersectionObserver | null = null;
    let animationStarted = false;

    const startCounter = () => {
      if (animationStarted) return;
      animationStarted = true;

      const duration = 1500; // 1.5 seconds
      const steps = 50;
      const stepTime = duration / steps;
      let currentStep = 0;

      const timer = setInterval(() => {
        currentStep++;
        const progress = currentStep / steps;
        const easeOutQuad = progress * (2 - progress);
        const nextValue = Math.floor(easeOutQuad * numericPart);

        if (currentStep >= steps) {
          setCount(numericPart);
          clearInterval(timer);
        } else {
          setCount(nextValue);
        }
      }, stepTime);
    };

    if (elementRef.current && typeof window.IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            startCounter();
          }
        },
        { threshold: 0.1 }
      );
      observer.observe(elementRef.current);
    } else {
      startCounter();
    }

    return () => {
      if (observer) {
        observer.disconnect();
      }
    };
  }, [numericPart]);

  return (
    <span ref={elementRef} className={`text-2xl md:text-3.5xl font-black block tracking-tight ${highlightColor}`}>
      {count}
      {suffix}
    </span>
  );
}

export default function App() {
  const formatDutyScheme = (hours: string, days: number | string): string => {
    let cleanHours = hours || "";
    // Remove extra spaces around slashes
    cleanHours = cleanHours.replace(/\s*\/\s*/g, "/");
    // Standardize 'hours' and 'day' case
    cleanHours = cleanHours.replace(/hours/gi, "Hours");
    cleanHours = cleanHours.replace(/day/gi, "Day");
    
    // If it does not contain "Hours" or "/Day" or "Day", but starts with a number or contains hours,
    // let's make it friendly: e.g. "8" or "8 hours" -> "8 Hours/Day"
    if (!cleanHours.includes("/Day") && !cleanHours.includes("Day")) {
      if (cleanHours.toLowerCase().includes("hours")) {
        cleanHours = cleanHours.replace(/Hours/i, "Hours/Day");
      } else {
        if (/^\d+$/.test(cleanHours.trim())) {
          cleanHours = `${cleanHours.trim()} Hours/Day`;
        } else {
          cleanHours = `${cleanHours} Hours/Day`;
        }
      }
    }

    const cleanDays = `${days} Days/Week`;
    return `${cleanHours}, ${cleanDays}`;
  };

  // Load dynamic CMS state from backend and initial template as fallback
  const [cmsData, setCmsData] = useState<CMSData>(INITIAL_CMS_DATA);
  const establishedYear = cmsData?.establishedDate ? (new Date(cmsData.establishedDate).getFullYear() || 1998) : 1998;

  // Synchronize browser favicon with uploaded company logo dynamically
  useEffect(() => {
    const faviconUrl = cmsData?.logoUrl;
    const links = document.querySelectorAll("link[rel='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']");
    if (faviconUrl) {
      links.forEach((link: any) => {
        link.href = faviconUrl;
      });
    } else {
      links.forEach((link: any) => {
        link.href = "/favicon.png";
      });
    }
  }, [cmsData?.logoUrl]);

  // Current active theme selection - locked to light mode
  const [currentThemeId, setCurrentThemeId] = useState<string>("light");

  // activePage routing state: 'home' | 'about' | 'mission' | 'chairman' | 'team' | 'legal'
  const [activePage, setActivePage] = useState<string>("home");

  // Email Subscription sidecar form states
  const [subscribeEmail, setSubscribeEmail] = useState("");
  const [subscribeLoading, setSubscribeLoading] = useState(false);
  const [subscribeMsg, setSubscribeMsg] = useState<{ type: "success" | "error" | null; text: string }>({ type: null, text: "" });
  const [alreadySubscribedEmail, setAlreadySubscribedEmail] = useState("");

  // Check on mount for an email unsubscribe request from the confirmation email
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const unsubEmail = params.get("unsubscribeEmail");
      if (unsubEmail) {
        setSubscribeEmail(unsubEmail);
        setActivePage("career"); // Go to careers section where form is shown
        
        const triggerUnsubscribeOnLoad = async () => {
          setSubscribeLoading(true);
          setSubscribeMsg({ type: null, text: "" });
          try {
            const res = await fetch("/api/unsubscribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: unsubEmail })
            });
            const data = await res.json();
            if (res.ok && data.success) {
              setSubscribeMsg({ type: "success", text: data.message || "Unsubscribed successfully. Your details have been deleted." });
              setSubscribeEmail("");
            } else {
              setSubscribeMsg({ type: "error", text: data.error || "Failed to unsubscribe automatically." });
            }
          } catch (err) {
            setSubscribeMsg({ type: "error", text: "Unsubscribe failed. Please verify connection." });
          } finally {
            setSubscribeLoading(false);
            // Clean URL query parameters so it doesn't trigger again
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete("unsubscribeEmail");
              window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
            } catch (e) {}
          }
        };
        triggerUnsubscribeOnLoad();
      }
    } catch (err) {
      console.warn("Unsubscribe parsing error", err);
    }
  }, []);

  const handleUnsubscribe = async (emailToUnsub: string) => {
    setSubscribeLoading(true);
    setSubscribeMsg({ type: null, text: "" });
    try {
      const res = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailToUnsub })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSubscribeMsg({ type: "success", text: data.message || "Permanently unsubscribed from our system." });
        setSubscribeEmail("");
        setAlreadySubscribedEmail("");
      } else {
        setSubscribeMsg({ type: "error", text: data.error || "Failed to unsubscribe. Please try again." });
      }
    } catch (err) {
      setSubscribeMsg({ type: "error", text: "Unsubscription failed. Please verify connection." });
    } finally {
      setSubscribeLoading(false);
    }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscribeEmail) return;

    // Trigger unsubscribe if we are in unsubscribe mode for this email
    if (alreadySubscribedEmail && alreadySubscribedEmail.trim().toLowerCase() === subscribeEmail.trim().toLowerCase()) {
      handleUnsubscribe(subscribeEmail.trim());
      return;
    }

    setSubscribeLoading(true);
    setSubscribeMsg({ type: null, text: "" });
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: subscribeEmail })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSubscribeMsg({ type: "success", text: data.message || "Subscribed successfully! Alerts enabled." });
        setSubscribeEmail("");
        setAlreadySubscribedEmail("");
      } else if (data.alreadySubscribed) {
        setSubscribeMsg({ type: "error", text: data.error || "This email is already subscribed to the alert system." });
        setAlreadySubscribedEmail(subscribeEmail);
      } else {
        setSubscribeMsg({ type: "error", text: data.error || "Failed to subscribe. Please try again." });
      }
    } catch (err) {
      setSubscribeMsg({ type: "error", text: "Subscription failed. Please verify connection." });
    } finally {
      setSubscribeLoading(false);
    }
  };

  // Keep track of visited pages
  const [visitedPages, setVisitedPages] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem("asialink_visited_pages");
      return saved ? JSON.parse(saved) : ["home"];
    } catch {
      return ["home"];
    }
  });

  useEffect(() => {
    if (activePage && !visitedPages.includes(activePage)) {
      const updated = [...visitedPages, activePage];
      setVisitedPages(updated);
      try {
        sessionStorage.setItem("asialink_visited_pages", JSON.stringify(updated));
      } catch (err) {
        console.warn(err);
      }
    }
  }, [activePage]);

  // Scroll to Top float button visibility state
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showAppMaintenancePopup, setShowAppMaintenancePopup] = useState(false);

  const handleAppButtonClick = (platform: "android" | "ios") => {
    const config = cmsData.mobileApps?.[platform];
    if (!config || config.type === "none") {
      setShowAppMaintenancePopup(true);
      return;
    }

    if (config.type === "file" && config.fileUrl) {
      // Direct download - use window.location.href which bypasses iframe dynamic a-tag security sandbox constraints
      try {
        window.location.href = config.fileUrl;
      } catch (e) {
        window.open(config.fileUrl, "_blank");
      }
    } else if (config.type === "link" && config.linkUrl) {
      // Redirect in new tab
      window.open(config.linkUrl, "_blank", "noopener,noreferrer");
    } else {
      setShowAppMaintenancePopup(true);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Fetch CMS data on mount and poll for real-time updates every 5 seconds (paused on admin panel to prevent form resets)
  useEffect(() => {
    let isMounted = true;
    const fetchCmsData = async () => {
      try {
        const response = await fetch("/api/cms");
        if (response.ok) {
          const contentType = response.headers.get("content-type") || "";
          if (!contentType.includes("application/json")) {
            // Guard against receiving non-JSON HTML (like intermediate container boot pages)
            return;
          }
          const data = await response.json();
          if (isMounted && data && typeof data === "object") {
            (window as any).__isCmsDataFetched = true;
            setCmsData({
              ...INITIAL_CMS_DATA,
              ...data,
              contactInfo: {
                ...INITIAL_CMS_DATA.contactInfo,
                ...(data.contactInfo || {})
              },
              chairmanMessage: {
                ...INITIAL_CMS_DATA.chairmanMessage,
                ...(data.chairmanMessage || {})
              },
              quotes: {
                ...INITIAL_CMS_DATA.quotes,
                ...(data.quotes || {})
              },
              guidingValues: Array.isArray(data.guidingValues) ? data.guidingValues : INITIAL_CMS_DATA.guidingValues,
              codeOfEthics: Array.isArray(data.codeOfEthics) ? data.codeOfEthics : INITIAL_CMS_DATA.codeOfEthics,
              codeOfConduct: Array.isArray(data.codeOfConduct) ? data.codeOfConduct : INITIAL_CMS_DATA.codeOfConduct,
              categoryGroups: Array.isArray(data.categoryGroups) ? data.categoryGroups : INITIAL_CMS_DATA.categoryGroups,
              selectionSteps: Array.isArray(data.selectionSteps) ? data.selectionSteps : INITIAL_CMS_DATA.selectionSteps,
              notices: Array.isArray(data.notices) ? data.notices : INITIAL_CMS_DATA.notices,
              vacancies: Array.isArray(data.vacancies) ? data.vacancies : INITIAL_CMS_DATA.vacancies,
              teamMembers: Array.isArray(data.teamMembers) ? data.teamMembers : INITIAL_CMS_DATA.teamMembers,
              clients: Array.isArray(data.clients) ? data.clients : INITIAL_CMS_DATA.clients,
              privacyPolicy: data.privacyPolicy ? {
                ...INITIAL_CMS_DATA.privacyPolicy!,
                ...data.privacyPolicy,
                text: typeof data.privacyPolicy.text === "string" ? data.privacyPolicy.text : (INITIAL_CMS_DATA.privacyPolicy?.text || ""),
                sections: Array.isArray(data.privacyPolicy.sections) ? data.privacyPolicy.sections : (INITIAL_CMS_DATA.privacyPolicy?.sections || [])
              } : INITIAL_CMS_DATA.privacyPolicy,
              termsConditions: data.termsConditions ? {
                ...INITIAL_CMS_DATA.termsConditions!,
                ...data.termsConditions,
                text: typeof data.termsConditions.text === "string" ? data.termsConditions.text : (INITIAL_CMS_DATA.termsConditions?.text || ""),
                sections: Array.isArray(data.termsConditions.sections) ? data.termsConditions.sections : (INITIAL_CMS_DATA.termsConditions?.sections || [])
              } : INITIAL_CMS_DATA.termsConditions,
            });
          }
        }
      } catch (err) {
        console.log("Failed to fetch CMS data from backend:", err);
      }
    };

    fetchCmsData();

    const handleFocus = () => {
      fetchCmsData();
    };
    window.addEventListener("focus", handleFocus);

    let intervalId: any;
    if (activePage !== "admin") {
      intervalId = setInterval(fetchCmsData, 30000);
    }

    return () => {
      isMounted = false;
      window.removeEventListener("focus", handleFocus);
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [activePage]);



  // Escape and shortcut key global listener for Search modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsSearchOpen(false);
        setGlobalSearchQuery("");
      }
      // Ctrl+K or Cmd+K to toggle global search
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const activeTheme = PRESET_THEMES.find((t) => t.id === currentThemeId) || PRESET_THEMES[0];
  const isDark = currentThemeId === "dark";

  // Synchronize document's html class list for Tailwind dark: variants
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  // Mobile menu toggler
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Global search modal and text query states
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");

  // Quick interactive application form modal
  const [selectedVacancyForApply, setSelectedVacancyForApply] = useState<Vacancy | null>(null);
  const [selectedDemandDetail, setSelectedDemandDetail] = useState<Vacancy | null>(null);
  const [previewDemandLetter, setPreviewDemandLetter] = useState<Vacancy | null>(null);

  // Synchronize selected demand detail and preview demand letter with the latest fetched CMS vacancies
  useEffect(() => {
    if (selectedDemandDetail) {
      const updated = cmsData.vacancies.find((v) => v.id === selectedDemandDetail.id);
      if (updated && JSON.stringify(updated) !== JSON.stringify(selectedDemandDetail)) {
        setSelectedDemandDetail(updated);
      }
    }
    if (previewDemandLetter) {
      const updated = cmsData.vacancies.find((v) => v.id === previewDemandLetter.id);
      if (updated && JSON.stringify(updated) !== JSON.stringify(previewDemandLetter)) {
        setPreviewDemandLetter(updated);
      }
    }
  }, [cmsData.vacancies, selectedDemandDetail, previewDemandLetter]);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isCsrOpen, setIsCsrOpen] = useState(false);
  const [selectedNoticeDetail, setSelectedNoticeDetail] = useState<any | null>(null);
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const [applicationSuccess, setApplicationSuccess] = useState(false);
  const [applicationError, setApplicationError] = useState("");
  const [showAllCareers, setShowAllCareers] = useState(false);
  const [showAllNotices, setShowAllNotices] = useState(false);
  const [careerSearchText, setCareerSearchText] = useState("");
  const [copiedVacancyId, setCopiedVacancyId] = useState<string | null>(null);

  const lastRoutedHashRef = useRef<string>("");

  // Synchronize hash with page state for shareable permalinks
  useEffect(() => {
    const handleHashRouting = () => {
      const hash = window.location.hash || "";
      const cleanHash = hash.replace(/^#\/?/, ""); // e.g. "demand/heavy-truck-driver" or "about"
      
      const [pathPart, queryPart] = cleanHash.split("?");

      const didHashChange = lastRoutedHashRef.current !== hash;
      lastRoutedHashRef.current = hash;

      const hasGalleryId = pathPart === "gallery" && queryPart && queryPart.includes("id=");
      // Instantly reset scroll to top for distinct page changes to prevent mobile layout/scrolling flicker
      if (didHashChange && !["sectors", "steps"].includes(pathPart) && !hasGalleryId) {
        window.scrollTo(0, 0);
      }
      
      if (!pathPart || pathPart === "home") {
        setActivePage("home");
        setSelectedDemandDetail(null);
        return;
      }
      
      if (pathPart.startsWith("demand/")) {
        const slugOrId = pathPart.substring("demand/".length);
        const found = cmsData.vacancies?.find(
          (vac) => generateSlug(vac.title) === slugOrId || vac.id === slugOrId
        );
        if (found) {
          setSelectedDemandDetail(found);
          setActivePage("demand-detail");
        } else {
          // If the page was just loaded, wait or fallback
          setActivePage("demands");
          setSelectedDemandDetail(null);
        }
        return;
      }
      
      if (pathPart === "system_admin") {
        setActivePage("admin");
        setSelectedDemandDetail(null);
        return;
      }

      const validPages = [
        "about", "mission", "chairman", "team", "legal", 
        "demands", "notices", "services", "contact", "gallery"
      ];
      
      if (validPages.includes(pathPart)) {
        setActivePage(pathPart);
        setSelectedDemandDetail(null);
        return;
      }
      
      if (pathPart === "sectors") {
        setActivePage("home");
        setSelectedDemandDetail(null);
        setTimeout(() => {
          const el = document.getElementById("sectors-section");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 150);
        return;
      }
      
      if (pathPart === "steps") {
        setActivePage("home");
        setSelectedDemandDetail(null);
        setTimeout(() => {
          const el = document.getElementById("selection-section");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 150);
        return;
      }
      
      // Default fallback
      setActivePage("home");
      setSelectedDemandDetail(null);
    };

    window.addEventListener("hashchange", handleHashRouting);
    // Execute on initial mount and when vacancies list shifts
    handleHashRouting();

    return () => {
      window.removeEventListener("hashchange", handleHashRouting);
    };
  }, [cmsData.vacancies]);

  // Dynamic SEO & Metadata Updater for Every Page
  useEffect(() => {
    let title = "Asia Link Services Pvt. Ltd. | Nepal's Premier Manpower & Ethical Recruitment Agency";
    let desc = "Asia Link Services Pvt. Ltd. (Govt. License 119/055/056) is a premier, ISO-certified human resources and ethical recruitment agency based in Kathmandu, Nepal. We connect qualified Nepalese workers with global career opportunities.";
    let keywords = "Asia Link Services, manpower nepal, recruitment agency kathmandu, ethical sourcing, DOFE license 119, foreign employment nepal, gulf job recruitment, worker placement nepal, RBA compliance recruitment";

    switch (activePage) {
      case "home":
        title = "Asia Link Services Pvt. Ltd. | Nepal's Premier Manpower & Ethical Recruitment Agency";
        desc = "Asia Link Services Pvt. Ltd. (Govt. License 119/055/056) is a premier, ISO-certified human resources and ethical recruitment agency in Kathmandu, Nepal. Connecting qualified workers with global careers under fair compliance.";
        keywords = "manpower agency nepal, ethical recruitment, foreign employment nepal, licensed human resources kathmandu, rba compliance recruitment, asia link services";
        break;
      case "about":
        title = "About Us - Corporate Profile | Asia Link Services";
        desc = "Learn about Asia Link Services, Nepal's leading human resource recruitment firm. Our background, ISO credentials, and ethical recruitment standard practices.";
        keywords = "about asia link services, nepal recruitment agency profile, ethical manpower, recruitment credentials nepal, licensed manpower nepal";
        break;
      case "mission":
        title = "Our Mission, Vision & Values | Asia Link Services";
        desc = "Explore our strategic vision, corporate mission, and core values including transparency, ethics, sustainability, and worker welfare in international recruitment.";
        keywords = "recruitment mission, manpower values, corporate vision nepal, ethical employment values, worker welfare recruitment";
        break;
      case "chairman":
        title = "Chairman's Message | Asia Link Services";
        desc = "Read the official address from our Chairman on our commitment to professional, transparent, and fair-standards international recruitment from Nepal.";
        keywords = "chairman message, recruitment agency message, director speech manpower nepal, asialink chairman address";
        break;
      case "team":
        title = "Our Executive Team & Structure | Asia Link Services";
        desc = "Meet the executive leaders, administrative experts, and operational divisions behind the successful international mobilizations of Asia Link Services.";
        keywords = "manpower team nepal, recruitment agency management, executive officers asialink, kathmandu manpower staff";
        break;
      case "legal":
        title = "Corporate Credentials & License | Asia Link Services";
        desc = "View our official company profile, government license details (119/055/056), capital indices, and dynamic orientation credentials certified by the Govt of Nepal.";
        keywords = "government license 119 nepal, company profile pdf, manpower credentials kathmandu, recruitment licenses nepal";
        break;
      case "services":
        title = "Recruitment & Sourcing Services | Asia Link Services";
        desc = "Our premier recruitment services include skilled talent sourcing, diagnostic pre-screening, orientation, medical vetting, and compliant global mobilization.";
        keywords = "recruitment services, talent sourcing nepal, pre-screening workers, mobilization services, human resource solutions kathmandu";
        break;
      case "demands":
        title = "Active Careers & Job Vacancies | Asia Link Services";
        desc = "Browse active international employment vacancies, official demand letters, and RBA-compliant job openings in Malaysia, Europe, and the Middle East.";
        keywords = "gulf jobs nepal, malaysia job demands, manpower vacancies, ethical job openings, recruitment demand letters";
        break;
      case "demand-detail":
        if (selectedDemandDetail) {
          const jobTitle = selectedDemandDetail.title || "Job Vacancy";
          const location = selectedDemandDetail.location || "International";
          const company = selectedDemandDetail.companyName || "Global Employer";
          const salary = selectedDemandDetail.salary || "Competitive";
          const quota = selectedDemandDetail.recruitmentQuotaCode || "Active License";
          
          title = `Apply: ${jobTitle} in ${location} | Asia Link Services`;
          desc = `Excellent career opening for a ${jobTitle} at ${company} in ${location}. Monthly Salary: ${salary}. Quota Code: ${quota}. Apply securely via Asia Link Services!`;
          keywords = `${jobTitle} jobs nepal, work in ${location}, vacancy ${jobTitle}, hire from nepal, asialink recruitment, ${company} vacancy`;
        } else {
          title = "Job Career Detail | Asia Link Services";
          desc = "View specific international job requirements, criteria, salary details, and apply online today.";
        }
        break;
      case "notices":
        title = "Compliance Notices & News | Asia Link Services";
        desc = "Read official regulatory notices, compliance bulletins, pre-departure guidelines, and recruitment news from Asia Link Services Pvt. Ltd.";
        keywords = "manpower notices, recruitment updates nepal, dofe guidelines, foreign employment news, asialink notice board";
        break;
      case "gallery":
        title = "Media & Event Gallery | Asia Link Services";
        desc = "Explore our visual moments of pre-departure briefings, client delegation visits, trade test evaluations, and team activities in Kathmandu.";
        keywords = "manpower gallery nepal, recruitment interviews photos, orientation photo gallery, asialink media event highlights";
        break;
      case "contact":
        title = "Contact Us & Locations | Asia Link Services";
        desc = "Get in touch with Asia Link Services in Kathmandu, Nepal. Find our verified Google Maps location, phone numbers, emails, and submit an online inquiry.";
        keywords = "contact manpower agency, kathmandu recruitment contact, asialink address phone, hiring agency nepal location";
        break;
      case "admin":
        title = "System Management Portal | Asia Link Services";
        desc = "Authorized administrative control panel for CMS contents, active job demands, dynamic notification boards, and database operations.";
        keywords = "admin panel asialink";
        break;
      default:
        break;
    }

    // Update title
    document.title = title;

    // Helper function to update meta tag content
    const setMeta = (attrName: string, attrValue: string, content: string) => {
      let element = document.querySelector(`meta[${attrName}="${attrValue}"]`);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attrName, attrValue);
        document.head.appendChild(element);
      }
      element.setAttribute("content", content);
    };

    // Update primary meta tags
    setMeta("name", "title", title);
    setMeta("name", "description", desc);
    setMeta("name", "keywords", keywords);

    // Update Open Graph (Facebook) tags
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:url", window.location.href);

    // Update Twitter tags
    setMeta("property", "twitter:title", title);
    setMeta("property", "twitter:description", desc);
    setMeta("property", "twitter:url", window.location.href);

  }, [activePage, selectedDemandDetail]);

  const filteredCareers = useMemo(() => {
    return cmsData.vacancies.filter((vac) => {
      if (!vac.active) return false;
      if (!careerSearchText) return true;
      const term = careerSearchText.toLowerCase();
      return (
        (vac.title && vac.title.toLowerCase().includes(term)) ||
        (vac.companyName && vac.companyName.toLowerCase().includes(term)) ||
        (vac.location && vac.location.toLowerCase().includes(term)) ||
        (vac.recruitmentQuotaCode && vac.recruitmentQuotaCode.toLowerCase().includes(term)) ||
        (vac.salary && vac.salary.toLowerCase().includes(term)) ||
        (vac.subJobs && Array.isArray(vac.subJobs) && vac.subJobs.some(sub => sub.jobTitle && sub.jobTitle.toLowerCase().includes(term)))
      );
    });
  }, [cmsData.vacancies, careerSearchText]);

  const getCategoryForDemand = (title: string): string => {
    if (!title) return "General";
    const cleanTitle = title.trim().toLowerCase();
    
    // Check if categoryGroups matches
    const groups = cmsData.categoryGroups || [];
    for (const group of groups) {
      if (group.categories) {
        for (const cat of group.categories) {
          if (cleanTitle.includes(cat.trim().toLowerCase()) || cat.trim().toLowerCase().includes(cleanTitle)) {
            return cat;
          }
        }
      }
    }
    // Fallback: use first two words
    const words = title.split(" ");
    return words.length > 2 ? words.slice(0, 2).join(" ") : title;
  };

  // Top 5 Demands sorted by seats/openings
  const topDemands = useMemo(() => {
    return [...cmsData.vacancies]
      .filter(vac => vac.active)
      .sort((a, b) => {
        const totalA = (a.positionsMale || 0) + (a.positionsFemale || 0);
        const totalB = (b.positionsMale || 0) + (b.positionsFemale || 0);
        return totalB - totalA;
      })
      .slice(0, 5);
  }, [cmsData.vacancies]);

  // Top 5 Job Positions derived dynamically from listed demands (using Specific Job Positions from Sub-Jobs)
  const topCategories = useMemo(() => {
    const counts: Record<string, number> = {};
    cmsData.vacancies.forEach(vac => {
      if (!vac.active) return;
      if (vac.subJobs && vac.subJobs.length > 0) {
        vac.subJobs.forEach(sub => {
          if (sub.jobTitle) {
            const name = sub.jobTitle.trim();
            const seats = (Number(sub.positionsMale) || 0) + (Number(sub.positionsFemale) || 0);
            counts[name] = (counts[name] || 0) + (seats > 0 ? seats : 1);
          }
        });
      } else {
        if (vac.title) {
          const name = vac.title.trim();
          const seats = (Number(vac.positionsMale) || 0) + (Number(vac.positionsFemale) || 0);
          counts[name] = (counts[name] || 0) + (seats > 0 ? seats : 1);
        }
      }
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [cmsData.vacancies]);

  const handleCopyDemandLink = (vac: Vacancy) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/demand/${generateSlug(vac.title)}`;
    let successful = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(shareUrl);
        successful = true;
      }
    } catch (e) {
      console.warn("Clipboard API failed, using fallback:", e);
    }

    if (!successful) {
      try {
        const textArea = document.createElement("textarea");
        textArea.value = shareUrl;
        textArea.style.position = "fixed";
        textArea.style.top = "0";
        textArea.style.left = "0";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
        successful = true;
      } catch (err) {
        console.error("Fallback copy failed:", err);
      }
    }

    setCopiedVacancyId(vac.id);
    setTimeout(() => setCopiedVacancyId(null), 2000);
  };

  const [applicantForm, setApplicantForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    skills: "",
    experienceYears: "2",
    nepalHomeProvince: "Bagamati Province",
    message: ""
  });

  // File drag & drop resume attachment state
  const [uploadedResume, setUploadedResume] = useState<File | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);

  // Form handling functions
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setUploadedResume(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadedResume(e.target.files[0]);
    }
  };

  const submitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplicationSubmitted(true);
    setApplicationError("");
    setApplicationSuccess(false);
    
    try {
      let cvBase64 = "";
      if (uploadedResume) {
        cvBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(uploadedResume);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (err) => reject(err);
        });
      }

      const res = await fetch("/api/applications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          fullName: applicantForm.fullName,
          email: applicantForm.email,
          phone: applicantForm.phone,
          permanentAddress: applicantForm.nepalHomeProvince,
          temporaryAddress: "",
          passportNo: "",
          dateOfBirth: "",
          academicQualification: applicantForm.skills,
          experience: `Years of experience: ${applicantForm.experienceYears}. Message: ${applicantForm.message || "None"}`,
          selectedJobTitle: selectedVacancyForApply ? selectedVacancyForApply.title : "General Sourcing Intake",
          cvBase64,
          cvName: uploadedResume ? uploadedResume.name : ""
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setApplicantForm({
          fullName: "",
          email: "",
          phone: "",
          skills: "",
          experienceYears: "2",
          nepalHomeProvince: "Bagamati Province",
          message: ""
        });
        setUploadedResume(null);
        setApplicationSuccess(true);
      } else {
        setApplicationError(data.error || "Failed to submit application. Please try again.");
      }
    } catch (err: any) {
      setApplicationError(`Network connection issue: ${err.message}`);
    } finally {
      setApplicationSubmitted(false);
    }
  };

  // Inline view scroll helper with direct cross-page support
  const scrollToView = (id: string) => {
    if (activePage !== "home") {
      setActivePage("home");
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 150);
    } else {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    setIsMobileMenuOpen(false);
  };

  // Dedicated page transition router with top-level reset
  const navigateToPage = (pageName: string, itemSlug?: string) => {
    setIsMobileMenuOpen(false);
    if (pageName === "sectors") {
      window.location.hash = "#/sectors";
      return;
    }
    if (pageName === "steps") {
      window.location.hash = "#/steps";
      return;
    }
    if (pageName === "demand-detail") {
      const slug = itemSlug || (selectedDemandDetail ? generateSlug(selectedDemandDetail.title) : "");
      if (slug) {
        window.location.hash = `#/demand/${slug}`;
      } else {
        window.location.hash = `#/demands`;
      }
      return;
    }
    if (pageName === "admin") {
      window.location.hash = "#/system_admin";
      return;
    }
    if (pageName === "home") {
      window.location.hash = "#/";
      return;
    }
    window.location.hash = `#/${pageName}`;
  };

  // Dynamic notices list resolving from cmsData on the server
  const noticesList = useMemo(() => {
    return cmsData.notices || [];
  }, [cmsData.notices]);

  // Search over pages, occupational categories/specializations, active vacancies, notices, team members, branches, services, gallery, and corporate credentials
  const searchResults = useMemo(() => {
    if (!globalSearchQuery.trim()) return [];
    
    const query = globalSearchQuery.toLowerCase();
    const results: { type: "page" | "job" | "sector" | "notice" | "team" | "branch" | "service" | "gallery" | "meta"; title: string; subtitle: string; action: () => void }[] = [];

    // 1. Pages matching
    const sitePages = [
      { key: "home", title: "Home Portal", subtitle: "Main hub covering notice board, occupational specializations, selection modes, and global affiliates" },
      { key: "about", title: "About Us - Introduction", subtitle: "Asia Link's corporate introduction and creed" },
      { key: "services", title: "Services - Corporate Capabilities", subtitle: "Placement, pre-screening, diagnostic vetting, orientation and complete mobilization services for Nepalese recruitment" },
      { key: "mission", title: "About Us - Mission & Vision", subtitle: "Our core strategic values, corporate missions and long-term goals" },
      { key: "chairman", title: "About Us - Chairman's Message", subtitle: "Official corporate address and Nepalese orientation key statement" },
      { key: "team", title: "About Us - Executive Team & Structure", subtitle: "Corporate executive officers and operational division graph" },
      { key: "legal", title: "About Us - Company Profile", subtitle: "Official corporate profile document reader, regulatory permit credentials, standing capital indices" },
      { key: "demands", title: "Active Careers & Demand Letters", subtitle: "Live verified international employment vacancies and RBA compliance details" },
      { key: "contact", title: "Communications & Contact Channels", subtitle: "Interactive office coordinates, support email ticket Desk, corporate map" },
      { key: "notices", title: "Regulations & Notices Archive", subtitle: "Official compliance directives, regulatory definitions, ethical standards, and legal covenants" },
      { key: "gallery", title: "Media & Accomplishments Gallery", subtitle: "Visual portfolio, deployment photos, pre-departure seminars, videos, and documented milestones" },
    ];

    sitePages.forEach((p) => {
      if (p.title.toLowerCase().includes(query) || p.subtitle.toLowerCase().includes(query) || p.key.toLowerCase().includes(query)) {
        results.push({
          type: "page",
          title: p.title,
          subtitle: p.subtitle,
          action: () => {
            navigateToPage(p.key);
            setIsSearchOpen(false);
            setGlobalSearchQuery("");
          }
        });
      }
    });

    // 2. Active Job Vacancies
    if (cmsData.vacancies) {
      cmsData.vacancies.forEach((v) => {
        if (v.active && (
          v.title.toLowerCase().includes(query) || 
          v.location.toLowerCase().includes(query) || 
          v.companyName.toLowerCase().includes(query) ||
          (v.recruitmentQuotaCode && v.recruitmentQuotaCode.toLowerCase().includes(query)) ||
          (v.salary && v.salary.toLowerCase().includes(query))
        )) {
          results.push({
            type: "job",
            title: `${v.title} (${v.location})`,
            subtitle: `Employer: ${v.companyName} • Salary: ${v.salary} • Quota Code: ${v.recruitmentQuotaCode || 'Active License'}`,
            action: () => {
              navigateToPage("demand-detail", generateSlug(v.title));
              setIsSearchOpen(false);
              setGlobalSearchQuery("");
            }
          });
        }
      });
    }

    // 3. Category Groups and Specific Roles
    if (cmsData.categoryGroups) {
      cmsData.categoryGroups.forEach((grp) => {
        const matchesGroup = grp.title.toLowerCase().includes(query);
        const matchedRoles = grp.categories.filter(cat => cat.toLowerCase().includes(query));
        
        if (matchesGroup || matchedRoles.length > 0) {
          results.push({
            type: "sector",
            title: `Sector: ${grp.title}`,
            subtitle: `Vetted Roles: ${matchedRoles.length > 0 ? matchedRoles.slice(0, 3).join(", ") : grp.categories.slice(0, 3).join(", ")}...`,
            action: () => {
              navigateToPage("home");
              setIsSearchOpen(false);
              setGlobalSearchQuery("");
              setTimeout(() => {
                scrollToView("sectors-section");
              }, 120);
            }
          });
        }
      });
    }

    // 4. Compliance Notices & Bulletins
    if (cmsData.notices) {
      cmsData.notices.forEach((n) => {
        if (n.title.toLowerCase().includes(query) || (n.description && n.description.toLowerCase().includes(query))) {
          results.push({
            type: "notice",
            title: `Notice: ${n.title}`,
            subtitle: `Published: ${n.date} • Category: ${n.tag || "General"}`,
            action: () => {
              navigateToPage("notices");
              setIsSearchOpen(false);
              setGlobalSearchQuery("");
              setTimeout(() => {
                const element = document.getElementById("notices");
                if (element) {
                  element.scrollIntoView({ behavior: "smooth", block: "start" });
                }
              }, 120);
            }
          });
        }
      });
    }

    // 5. Executive Officers & Staff Profiles
    if (cmsData.teamMembers) {
      cmsData.teamMembers.forEach((t) => {
        if (t.name.toLowerCase().includes(query) || t.role.toLowerCase().includes(query) || (t.shortDescription && t.shortDescription.toLowerCase().includes(query))) {
          results.push({
            type: "team",
            title: `Team: ${t.name}`,
            subtitle: `${t.role} • Corporate Representative`,
            action: () => {
              navigateToPage("team");
              setIsSearchOpen(false);
              setGlobalSearchQuery("");
            }
          });
        }
      });
    }

    // 6. Corporate Branches & Liaison Coordinates (and general branch search terms)
    const branchQueryMatches = ["branch", "branches", "sub-office", "regional", "center", "location", "kathmandu", "pokhara", "contact info", "phone", "email", "address", "telephone", "mobile"];
    const isBranchTerm = branchQueryMatches.some(term => term.includes(query) || query.includes(term));
    if (isBranchTerm) {
      results.push({
        type: "branch",
        title: "All Branch Offices & Regional Centers",
        subtitle: "View full contact info, Google Maps coordinates, and contact officers across regional hubs",
        action: () => {
          navigateToPage("contact");
          setIsSearchOpen(false);
          setGlobalSearchQuery("");
          setTimeout(() => {
            scrollToView("branches-section");
          }, 120);
        }
      });
    }

    if (cmsData.branches) {
      cmsData.branches.forEach((b) => {
        const nameMatch = b.name.toLowerCase().includes(query);
        const addrMatch = b.address.toLowerCase().includes(query);
        const contactPersonMatch = b.contactPersonName && b.contactPersonName.toLowerCase().includes(query);
        const phoneMatch = b.contactNo && b.contactNo.toLowerCase().includes(query);
        const emailMatch = b.email && b.email.toLowerCase().includes(query);
        
        if (nameMatch || addrMatch || contactPersonMatch || phoneMatch || emailMatch) {
          results.push({
            type: "branch",
            title: `Branch: ${b.name}`,
            subtitle: `${b.address} • Officer: ${b.contactPersonName || 'Desk Support'} • Phone: ${b.contactNo || b.email || ''}`,
            action: () => {
              navigateToPage("contact");
              setIsSearchOpen(false);
              setGlobalSearchQuery("");
              setTimeout(() => {
                scrollToView("branches-section");
              }, 120);
            }
          });
        }
      });
    }

    // 7. Services & Sourcing Capabilities
    const defaultServicesList = [
      { id: "sourcing", title: "Global Talent Sourcing & Mobilization", description: "Harnessing the unmatched work ethic of Nepalese labor across provinces." },
      { id: "screening", title: "Vigorous Pre-Screening & Skills Testing", description: "Vetting competence through accredited trade-test centers." },
      { id: "vetting", title: "Medical & Compliance Cleanliness", description: "Facilitating full biometric and health screening via executive partner centers." },
      { id: "seminar", title: "Pre-Departure Orientation & Training", description: "Empowering candidates for success in host countries." },
      { id: "plane", title: "Safe Flight Coordination & Biometrics", description: "Worry-free transitions with complete flight clearance and visual security indices." },
      { id: "post-arrival", title: "Post-Deployment Liaison & Care", description: "Ensuring stable, productive transitions for both employers and recruits." },
    ];
    const servicesToSearch = cmsData.servicesSection?.services || defaultServicesList;
    servicesToSearch.forEach((s: any) => {
      if (s.title.toLowerCase().includes(query) || (s.description && s.description.toLowerCase().includes(query))) {
        results.push({
          type: "service",
          title: `Service: ${s.title}`,
          subtitle: s.description || "Corporate mobilization capability",
          action: () => {
            navigateToPage("services");
            setIsSearchOpen(false);
            setGlobalSearchQuery("");
          }
        });
      }
    });

    // 8. Gallery, Accomplishments, and Media terms
    const galleryQueryMatches = ["gallery", "photos", "images", "media", "album", "videos", "pictures", "events", "accomplishments", "milestones", "deployments", "departure", "seminar"];
    const isGalleryTerm = galleryQueryMatches.some(term => term.includes(query) || query.includes(term));
    if (isGalleryTerm) {
      results.push({
        type: "gallery",
        title: "Media & Accomplishments Gallery",
        subtitle: "View photos and videos documenting candidate departures, pre-departure seminars, and our golden history.",
        action: () => {
          navigateToPage("gallery");
          setIsSearchOpen(false);
          setGlobalSearchQuery("");
        }
      });
    }

    if (cmsData.gallery) {
      cmsData.gallery.forEach((g) => {
        const titleMatch = g.title.toLowerCase().includes(query);
        const descMatch = g.description && g.description.toLowerCase().includes(query);
        if (titleMatch || descMatch) {
          results.push({
            type: "gallery",
            title: `Gallery Item: ${g.title}`,
            subtitle: g.description || "Corporate gallery media item",
            action: () => {
              navigateToPage("gallery");
              setIsSearchOpen(false);
              setGlobalSearchQuery("");
            }
          });
        }
      });
    }

    // 9. Static Corporate Meta Indexes & Credentials (License, JITCO)
    const metaQueries = [
      { title: `Govt. License No: ${STATIC_COMPANY_META.govLicenseNo}`, subtitle: "Official government deployment permit index", match: ["license", "permit", "gov", "registration", "legal"] },
      { title: `JITCO Accreditation: No. ${STATIC_COMPANY_META.jitcoNo}`, subtitle: "Official Japan International Trainee Cooperation Organization credentials", match: ["jitco", "japan", "trainee", "accreditation"] },
    ];

    metaQueries.forEach((mq) => {
      const matchInTitle = mq.title.toLowerCase().includes(query);
      const matchInSubtitle = mq.subtitle.toLowerCase().includes(query);
      const matchInKeywords = mq.match.some(keyword => keyword.includes(query) || query.includes(keyword));
      if (matchInTitle || matchInSubtitle || matchInKeywords) {
        results.push({
          type: "meta",
          title: mq.title,
          subtitle: mq.subtitle,
          action: () => {
            navigateToPage("legal");
            setIsSearchOpen(false);
            setGlobalSearchQuery("");
          }
        });
      }
    });

    // 10. Office Hours & Timing
    const officeHoursDays = cmsData.officeHours?.days || "Sunday to Friday";
    const officeHoursTime = cmsData.officeHours?.hours || "9:00 AM – 5:00 PM";
    const officeHoursMatches = [
      "office hours", "working hours", "timing", "schedule", "sunday", "friday", "saturday", "weekend", "holiday", "open hours", "operating hours", "contact hours", "hours"
    ];
    if (
      officeHoursMatches.some(m => m.includes(query) || query.includes(m)) ||
      officeHoursDays.toLowerCase().includes(query) ||
      officeHoursTime.toLowerCase().includes(query)
    ) {
      results.push({
        type: "meta",
        title: `Office Hours: ${officeHoursDays}`,
        subtitle: `Operational Hours: ${officeHoursTime} • Available for support and candidate drop-ins`,
        action: () => {
          navigateToPage("contact");
          setIsSearchOpen(false);
          setGlobalSearchQuery("");
        }
      });
    }

    // 11. Ethical Benchmark, Sourcing, Procedures, and Sourcing Workflow
    const ethicalKeywords = ["ethical", "benchmark", "compliance", "rba", "responsible", "alliance", "zero fee", "fair recruitment", "standards", "sourcing", "procedure", "workflow", "steps", "selection", "pre-screening"];
    const isEthicalQuery = ethicalKeywords.some(kw => kw.includes(query) || query.includes(kw));
    const benchmarkTitle = cmsData.ethicalBenchmark?.title || "The Benchmark of Ethical Sourced Mobilization";
    const benchmarkDesc = cmsData.ethicalBenchmark?.description || "";
    const sourcingTitle = cmsData.sourcingProcedures?.title || "Sourcing & Orientation Procedures";
    const sourcingDesc = cmsData.sourcingProcedures?.description || "";

    if (isEthicalQuery || benchmarkTitle.toLowerCase().includes(query) || benchmarkDesc.toLowerCase().includes(query)) {
      results.push({
        type: "meta",
        title: benchmarkTitle,
        subtitle: "Asia Link's strict compliance guidelines, Zero-fee orientation, and RBA principles",
        action: () => {
          navigateToPage("home");
          setIsSearchOpen(false);
          setGlobalSearchQuery("");
          setTimeout(() => {
            scrollToView("ethical-standards-section");
          }, 120);
        }
      });
    }

    if (isEthicalQuery || sourcingTitle.toLowerCase().includes(query) || sourcingDesc.toLowerCase().includes(query)) {
      results.push({
        type: "meta",
        title: sourcingTitle,
        subtitle: sourcingDesc || "Comprehensive recruitment and orientation procedure workflow mapping",
        action: () => {
          navigateToPage("home");
          setIsSearchOpen(false);
          setGlobalSearchQuery("");
          setTimeout(() => {
            scrollToView("procedures-section");
          }, 120);
        }
      });
    }

    // 12. Corporate Social Responsibility (CSR) and Why Partner Content
    const csrKeywords = ["csr", "corporate social responsibility", "charity", "society", "sustainable", "community", "development", "nepal", "partner", "why partner", "trust", "heritage"];
    const isCsrQuery = csrKeywords.some(kw => kw.includes(query) || query.includes(kw));
    const csrTitle = cmsData.csrContent?.title || "Corporate Social Responsibility (CSR)";
    const csrSubtitle = cmsData.csrContent?.subtitle || "Sustainable Development Commitment";

    if (isCsrQuery || csrTitle.toLowerCase().includes(query) || csrSubtitle.toLowerCase().includes(query)) {
      results.push({
        type: "meta",
        title: csrTitle,
        subtitle: csrSubtitle,
        action: () => {
          setIsCsrOpen(true);
          setIsSearchOpen(false);
          setGlobalSearchQuery("");
        }
      });
    }

    // 13. Chairman Message Content
    const chairmanKeywords = ["chairman", "meelan", "kattel", "namaste", "salutation", "greetings", "message", "welcome", "president", "founder"];
    const isChairmanQuery = chairmanKeywords.some(kw => kw.includes(query) || query.includes(kw));
    const hasParagraphMatch = cmsData.chairmanMessage?.paragraphs?.some(p => p.toLowerCase().includes(query));

    if (isChairmanQuery || hasParagraphMatch) {
      results.push({
        type: "team",
        title: `Chairman's Welcome: ${cmsData.chairmanMessage?.name || 'Meelan Kattel'}`,
        subtitle: "Official welcome address to candidates, affiliates, and global corporate partners",
        action: () => {
          navigateToPage("chairman");
          setIsSearchOpen(false);
          setGlobalSearchQuery("");
        }
      });
    }

    return results;
  }, [globalSearchQuery, cmsData, navigateToPage]);

  if (cmsData?.maintenanceMode && activePage !== "admin") {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-950 text-white font-sans overflow-hidden px-4 relative selection:bg-[#e31e24] selection:text-white">
        
        {/* Subtle background glow effect */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#e31e24]/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-md w-full relative z-10 text-center space-y-8 p-8 md:p-10 rounded-3xl border border-slate-900 bg-slate-900/40 backdrop-blur-md shadow-2xl animate-fade-in">
          
          {/* Company Logo */}
          <div className="flex justify-center">
            {cmsData.logoUrl ? (
              <img 
                src={cmsData.logoUrl} 
                alt="Asia Link Services" 
                className="h-12 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="text-xl font-mono font-black px-4 py-1.5 bg-[#e31e24] text-white rounded uppercase tracking-[0.15em]">
                Asia Link Services
              </span>
            )}
          </div>

          {/* Animated Glow Shield/Alert Icon */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-[#e31e24]/20 blur-md animate-pulse" />
              <div className="relative p-5 bg-slate-900/80 border border-slate-800 rounded-2xl text-[#e31e24]">
                <ShieldAlert className="w-10 h-10 stroke-[1.5] animate-pulse" />
              </div>
            </div>
          </div>

          {/* Texts */}
          <div className="space-y-3">
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-white uppercase font-mono">
              System Under Maintenance
            </h1>
            <p className="text-xs md:text-sm text-slate-400 leading-relaxed max-w-sm mx-auto">
              Asia Link portals are currently undergoing scheduled upgrades, database maintenance and structural optimizations to serve you better.
            </p>
          </div>

          {/* Divider */}
          <div className="border-t border-dashed border-slate-800 my-2" />

          {/* Offline Sourcing Contact Support */}
          <div className="space-y-2 text-xs text-slate-500">
            <p className="font-bold text-slate-400">Need Immediate Assistance?</p>
            {cmsData.contactInfo?.phone && (
              <p className="flex items-center justify-center gap-1.5 hover:text-white transition-colors">
                <Phone className="w-3.5 h-3.5 text-[#e31e24]" />
                <span>{cmsData.contactInfo.phone}</span>
              </p>
            )}
            {cmsData.contactInfo?.email && (
              <p className="flex items-center justify-center gap-1.5 hover:text-white transition-colors">
                <Mail className="w-3.5 h-3.5 text-[#e31e24]" />
                <span>{cmsData.contactInfo.email}</span>
              </p>
            )}
          </div>

        </div>

        {/* Footer info */}
        <p className="mt-8 text-[10px] text-slate-600 font-mono tracking-wider text-center">
          &copy; 2026 Asia Link Services. All Rights Reserved.
        </p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${activeTheme.bgColor} ${activeTheme.textColor} font-sans selection:bg-amber-500 selection:text-slate-900 overflow-x-clip`}>
      
      {/* Primary Brand Header (Frozen/fixed with premium solid dark theme - ALWAYS DARK THEME) */}
      {activePage !== "admin" && (
        <>
          <header className="fixed top-0 left-0 right-0 z-50 transition-colors duration-300 border-b border-slate-900 bg-slate-950 shadow-md">
        <div className="max-w-full lg:px-12 xl:px-16 mx-auto px-4 md:px-6 h-22 flex items-center justify-between">
          
          {/* Logo container recreating Page 1 & 8 aesthetics */}
          <div 
            onClick={() => {
              navigateToPage("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }} 
            className="flex items-center cursor-pointer group hover:opacity-95 transition-opacity duration-300"
            title="Asia Link Services"
          >
            {cmsData.logoUrl ? (
              <img 
                src={cmsData.logoUrl}
                alt="Asia Link Services Pvt. Ltd."
                className="h-8 md:h-9 lg:h-11 w-auto max-w-[130px] md:max-w-[180px] lg:max-w-[230px] object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex items-center select-none">
                <span className="text-sm font-mono font-black px-3 py-1 bg-[#e31e24] text-white rounded uppercase tracking-[0.15em] shadow-md">
                  LOGO
                </span>
              </div>
            )}
          </div>

          {/* Nav Rails Desktop - text size increased to 15px font-extrabold with responsive transitions in dark aesthetics aligned to right */}
          <nav className="hidden lg:flex items-center gap-8 text-[15px] font-extrabold tracking-wide ml-auto mr-8">
            <button 
              onClick={() => navigateToPage("home")} 
              className={`transition-colors cursor-pointer border-b-2 py-1 ${
                activePage === "home" 
                  ? "text-[#e31e24] border-[#e31e24]" 
                  : "text-gray-200 hover:text-sky-400 border-transparent"
              }`}
            >
              Home
            </button>
            <button 
              onClick={() => navigateToPage("about")} 
              className={`transition-colors cursor-pointer border-b-2 py-1 ${
                ["about", "mission", "chairman", "team", "legal"].includes(activePage) 
                  ? "text-[#e31e24] border-[#e31e24]" 
                  : "text-gray-200 hover:text-sky-400 border-transparent"
              }`}
            >
              About Us
            </button>
            <button 
              onClick={() => navigateToPage("services")} 
              className={`transition-colors cursor-pointer border-b-2 py-1 ${
                activePage === "services" 
                  ? "text-[#e31e24] border-[#e31e24]" 
                  : "text-gray-200 hover:text-sky-400 border-transparent"
              }`}
            >
              Services
            </button>
            <button 
              onClick={() => navigateToPage("demands")} 
              className={`transition-colors cursor-pointer border-b-2 py-1 ${
                ["demands", "demand-detail"].includes(activePage) 
                  ? "text-[#e31e24] border-[#e31e24]" 
                  : "text-gray-200 hover:text-sky-400 border-transparent"
              }`}
            >
              Active Careers
            </button>
            <button 
              onClick={() => navigateToPage("gallery")} 
              className={`transition-colors cursor-pointer border-b-2 py-1 ${
                activePage === "gallery" 
                  ? "text-[#e31e24] border-[#e31e24]" 
                  : "text-gray-200 hover:text-sky-400 border-transparent"
              }`}
            >
              Gallery
            </button>
            <button 
              onClick={() => navigateToPage("contact")} 
              className={`transition-colors cursor-pointer border-b-2 py-1 ${
                activePage === "contact" 
                  ? "text-[#e31e24] border-[#e31e24]" 
                  : "text-gray-200 hover:text-sky-400 border-transparent"
              }`}
            >
              Contact Us
            </button>
          </nav>

          {/* Right Header controls: Classic Dark & Light Switcher with icon-only circular buttons */}
          <div className="flex items-center gap-4">
            
            {/* Theme Toggle Button */}
            <button
              onClick={() => setCurrentThemeId(prev => prev === "dark" ? "light" : "dark")}
              className="p-3 rounded-full border border-slate-800 bg-slate-900/80 text-amber-400 hover:text-amber-300 hover:bg-slate-800 hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer flex items-center justify-center shadow-sm"
              title="Toggle theme mode"
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5 text-sky-400" />}
            </button>

            {/* Search Icon Button */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="p-3 rounded-full border border-slate-800 bg-slate-900/80 text-gray-300 hover:text-white hover:bg-slate-800 hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer flex items-center justify-center shadow-sm"
              title="Search Site (Ctrl+K)"
            >
              <Search className="w-5 h-5 shrink-0" />
            </button>



            {/* Mobile menu trigger */}
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2.5 rounded-xl border bg-slate-900 hover:bg-slate-800 text-gray-200 border-slate-800 lg:hidden"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed inset-x-0 top-22 z-30 border-b p-6 flex flex-col gap-3 shadow-xl max-h-[calc(100vh-88px)] overflow-y-auto bg-[#0f172a] border-slate-800 text-gray-200"
          >
            {/* Simple Mobile Menu Links */}
            <button 
              onClick={() => { navigateToPage("home"); setIsMobileMenuOpen(false); }} 
              className={`text-left py-2.5 px-3 font-extrabold text-base transition-colors border-b ${
                activePage === "home" 
                  ? "text-[#e31e24] border-b-[#e31e24]" 
                  : "text-gray-200 hover:text-sky-400 border-b-white/5"
              }`}
            >
              Home
            </button>
            <button 
              onClick={() => { navigateToPage("services"); setIsMobileMenuOpen(false); }} 
              className={`text-left py-2.5 px-3 font-extrabold text-base transition-colors border-b ${
                activePage === "services" 
                  ? "text-[#e31e24] border-b-[#e31e24]" 
                  : "text-gray-200 hover:text-sky-400 border-b-white/5"
              }`}
            >
              Services
            </button>
            
            {/* Expanded About Us Hub for Mobile */}
            <div className="flex flex-col border-b border-white/5 pb-2">
              <div className="flex justify-between items-center py-2 px-3">
                <span className="font-extrabold text-base text-gray-200">About Us</span>
                <span className="text-[10px] font-mono text-[#e31e24] uppercase tracking-wider font-extrabold">Corporate Hub</span>
              </div>
              <div className="flex flex-col pl-4 gap-1 mt-1">
                <button 
                  onClick={() => { navigateToPage("about"); }} 
                  className={`text-left py-2 px-3 rounded-xl text-sm font-bold transition-all flex items-center gap-2 border ${
                    activePage === "about" 
                      ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" 
                      : "text-slate-400 hover:text-white border-transparent"
                  }`}
                >
                  <Info className="w-4 h-4" />
                  <span>Introduction</span>
                </button>
                <button 
                  onClick={() => { navigateToPage("mission"); }} 
                  className={`text-left py-2 px-3 rounded-xl text-sm font-bold transition-all flex items-center gap-2 border ${
                    activePage === "mission" 
                      ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" 
                      : "text-slate-400 hover:text-white border-transparent"
                  }`}
                >
                  <PlaneTakeoff className="w-4 h-4" />
                  <span>Mission & Vision</span>
                </button>
                <button 
                  onClick={() => { navigateToPage("chairman"); }} 
                  className={`text-left py-2 px-3 rounded-xl text-sm font-bold transition-all flex items-center gap-2 border ${
                    activePage === "chairman" 
                      ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" 
                      : "text-slate-400 hover:text-white border-transparent"
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Chairman Message</span>
                </button>
                <button 
                  onClick={() => { navigateToPage("team"); }} 
                  className={`text-left py-2 px-3 rounded-xl text-sm font-bold transition-all flex items-center gap-2 border ${
                    activePage === "team" 
                      ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" 
                      : "text-slate-400 hover:text-white border-transparent"
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Our Team</span>
                </button>
                <button 
                  onClick={() => { navigateToPage("legal"); }} 
                  className={`text-left py-2 px-3 rounded-xl text-sm font-bold transition-all flex items-center gap-2 border ${
                    activePage === "legal" 
                      ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" 
                      : "text-slate-400 hover:text-white border-transparent"
                  }`}
                >
                  <FileCheck className="w-4 h-4" />
                  <span>Company Profile</span>
                </button>
              </div>
            </div>
            
            <button 
              onClick={() => { navigateToPage("demands"); setIsMobileMenuOpen(false); }} 
              className={`text-left py-2.5 px-3 font-extrabold text-base transition-colors border-b ${
                ["demands", "demand-detail"].includes(activePage) 
                  ? "text-[#e31e24] border-b-[#e31e24]" 
                  : "text-gray-200 hover:text-sky-400 border-b-white/5"
              }`}
            >
              Careers & Demands
            </button>
            <button 
              onClick={() => { navigateToPage("gallery"); setIsMobileMenuOpen(false); }} 
              className={`text-left py-2.5 px-3 font-extrabold text-base transition-colors border-b ${
                activePage === "gallery" 
                  ? "text-[#e31e24] border-b-[#e31e24]" 
                  : "text-gray-200 hover:text-sky-400 border-b-white/5"
              }`}
            >
              Gallery
            </button>
            <button 
              onClick={() => { navigateToPage("contact"); setIsMobileMenuOpen(false); }} 
              className={`text-left py-2.5 px-3 font-extrabold text-base transition-colors border-b ${
                activePage === "contact" 
                  ? "text-[#e31e24] border-b-[#e31e24]" 
                  : "text-gray-200 hover:text-[#e31e24] border-b-white/5"
              }`}
            >
              Contact Us
            </button>
          </motion.div>
        )}
      </AnimatePresence>
        </>
      )}

      {/* Render Cinematic Wide Banner ONLY ON HOME PORTAL */}
      {activePage === "home" && (
        <>
          <HeroSection
            cmsData={cmsData}
            theme={activeTheme}
            onScrollToCategories={() => navigateToPage("sectors")}
            onScrollToVacancies={() => navigateToPage("demands")}
            onNavigateToPage={navigateToPage}
          />
          <CelebrationSection cmsData={cmsData} isDark={isDark} />
        </>
      )}

      {/* SUBPAGE HERO HEADER REMOVED PER USER REQUEST */}

      {/* MAIN CONTAINER LAYOUT WITH SPARKLED NEGATIVE SPACES */}
      <main className={
        activePage === "admin" 
          ? "w-full min-h-[100dvh] md:h-screen flex flex-col md:overflow-hidden bg-slate-950" 
          : ["gallery", "contact"].includes(activePage)
            ? "w-full pt-28 pb-16 px-0 mx-0"
            : `max-w-full lg:px-12 xl:px-16 mx-auto px-4 md:px-6 w-full ${
                activePage === "home" ? "py-0" : "pt-28 pb-16"
              }`
      }>

        {activePage === "admin" ? (
          <React.Suspense fallback={
            <div className="w-full min-h-[100dvh] md:h-screen flex flex-col items-center justify-center bg-slate-950 text-white p-6 space-y-4">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-cyan-400"></div>
              <p className="text-xs font-mono tracking-widest text-slate-400 uppercase animate-pulse">Loading Administration Console...</p>
            </div>
          }>
            <AdminPanel
              cmsData={cmsData}
              onSaveCMS={async (updatedData) => {
                setCmsData(updatedData);
                try {
                  const token = sessionStorage.getItem("asialink_admin_token") || "";
                  const response = await fetch("/api/cms", {
                    method: "POST",
                    headers: { 
                      "Content-Type": "application/json",
                      "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify(updatedData),
                  });
                  const result = await response.json();
                  console.log("Global disk synchronization result:", result);
                } catch (error) {
                  console.log("Failed to sync CMS dynamically to node backend: ", error);
                }
              }}
              onExit={() => navigateToPage("home")}
              isDark={isDark}
              theme={activeTheme}
              onToggleTheme={() => {
                setCurrentThemeId(prev => prev === "dark" ? "light" : "dark");
              }}
            />
          </React.Suspense>
        ) : ["about", "mission", "chairman", "team", "legal"].includes(activePage) ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
            
            {/* Elegant Left Sidebar Card (3 Columns) - Desktop ONLY (Hidden on mobile/tablet) */}
            <aside className={`hidden lg:block lg:col-span-3 rounded-3xl p-5 lg:sticky lg:top-28 lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto h-auto lg:self-start backdrop-blur-xl space-y-5 shadow-2xl border ${
              isDark 
                ? "bg-slate-950/80 border-slate-900/60" 
                : "bg-white border-slate-200"
            }`}>
              <div className={`px-3 py-1.5 bg-gradient-to-r border-l-2 mb-2 ${
                isDark 
                  ? "from-[#e31e24]/10 via-transparent to-transparent border-[#e31e24]" 
                  : "from-[#e31e24]/5 via-transparent to-transparent border-[#e31e24]"
              }`}>
                <span className={`text-[10px] font-mono uppercase tracking-widest font-extrabold ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}>
                  Corporate Info
                </span>
                <p className="text-[9px] text-[#e31e24] font-mono mt-0.5">ASIA LINK HUB</p>
              </div>

              <div className="flex flex-col gap-2 w-full shrink-0">
                {/* Introduction Link */}
                <button
                  onClick={() => navigateToPage("about")}
                  className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-left text-xs font-extrabold font-mono tracking-wide transition-all cursor-pointer w-full justify-between group border ${
                    activePage === "about"
                      ? isDark 
                        ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20 shadow-md shadow-cyan-950/20"
                        : "bg-cyan-50 text-[#0073aa] border-cyan-200/80 shadow-xs"
                      : isDark
                        ? "text-slate-400 hover:text-white hover:bg-slate-900/40 border-transparent"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Info className={`w-4 h-4 ${
                      activePage === "about" 
                        ? isDark ? "text-cyan-400" : "text-[#0073aa]" 
                        : isDark ? "text-slate-400" : "text-slate-500"
                    }`} />
                    <span>Introduction</span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 -rotate-90 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-x-1" />
                </button>

                {/* Mission & Vision Link */}
                <button
                  onClick={() => navigateToPage("mission")}
                  className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-left text-xs font-extrabold font-mono tracking-wide transition-all cursor-pointer w-full justify-between group border ${
                    activePage === "mission"
                      ? isDark 
                        ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20 shadow-md shadow-cyan-950/20"
                        : "bg-cyan-50 text-[#0073aa] border-cyan-200/80 shadow-xs"
                      : isDark
                        ? "text-slate-400 hover:text-white hover:bg-slate-900/40 border-transparent"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <PlaneTakeoff className={`w-4 h-4 ${
                      activePage === "mission" 
                        ? isDark ? "text-cyan-400" : "text-[#0073aa]" 
                        : isDark ? "text-slate-400" : "text-slate-500"
                    }`} />
                    <span>Mission & Vision</span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 -rotate-90 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-x-1" />
                </button>

                {/* Chairman's Message Link */}
                <button
                  onClick={() => navigateToPage("chairman")}
                  className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-left text-xs font-extrabold font-mono tracking-wide transition-all cursor-pointer w-full justify-between group border ${
                    activePage === "chairman"
                      ? isDark 
                        ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20 shadow-md shadow-cyan-950/20"
                        : "bg-cyan-50 text-[#0073aa] border-cyan-200/80 shadow-xs"
                      : isDark
                        ? "text-slate-400 hover:text-white hover:bg-slate-900/40 border-transparent"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <UserCheck className={`w-4 h-4 ${
                      activePage === "chairman" 
                        ? isDark ? "text-cyan-400" : "text-[#0073aa]" 
                        : isDark ? "text-slate-400" : "text-slate-500"
                    }`} />
                    <span>Chairman Message</span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 -rotate-90 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-x-1" />
                </button>

                {/* Our Team Link */}
                <button
                  onClick={() => navigateToPage("team")}
                  className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-left text-xs font-extrabold font-mono tracking-wide transition-all cursor-pointer w-full justify-between group border ${
                    activePage === "team"
                      ? isDark 
                        ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20 shadow-md shadow-cyan-950/20"
                        : "bg-cyan-50 text-[#0073aa] border-cyan-200/80 shadow-xs"
                      : isDark
                        ? "text-slate-400 hover:text-white hover:bg-slate-900/40 border-transparent"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Users className={`w-4 h-4 ${
                      activePage === "team" 
                        ? isDark ? "text-cyan-400" : "text-[#0073aa]" 
                        : isDark ? "text-slate-400" : "text-slate-500"
                    }`} />
                    <span>Our Team</span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 -rotate-90 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-x-1" />
                </button>

                {/* Company Profile Link */}
                <button
                  onClick={() => navigateToPage("legal")}
                  className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-left text-xs font-extrabold font-mono tracking-wide transition-all cursor-pointer w-full justify-between group border ${
                    activePage === "legal"
                      ? isDark 
                        ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20 shadow-md shadow-cyan-950/20"
                        : "bg-cyan-50 text-[#0073aa] border-cyan-200/80 shadow-xs"
                      : isDark
                        ? "text-slate-400 hover:text-white hover:bg-slate-900/40 border-transparent"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FileCheck className={`w-4 h-4 ${
                      activePage === "legal" 
                        ? isDark ? "text-cyan-400" : "text-[#0073aa]" 
                        : isDark ? "text-slate-400" : "text-slate-500"
                    }`} />
                    <span>Company Profile</span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 -rotate-90 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-x-1" />
                </button>
              </div>

              {/* Sidebar Help Widget */}
              <div className={`pt-4 border-t text-[10px] leading-relaxed font-sans ${
                isDark ? "border-slate-900/60 text-slate-500" : "border-slate-100 text-slate-500"
              }`}>
                <span className="font-extrabold text-[#e31e24] block mb-1">Direct Assistance</span>
                Need validation or corporate verification? Contact our Board secretariat directly at <span className={isDark ? "text-gray-300" : "text-slate-700 font-medium"}>jobasialink119@gmail.com</span>.
              </div>
            </aside>

            {/* Subpage content (9 columns on desktop, 12 on mobile) */}
            <div className="col-span-1 lg:col-span-9 space-y-12 w-full">
              {/* COMPONENTIZED CORPORATE PROFILES & SECTIONS */}
              {["about", "mission", "chairman", "legal"].includes(activePage) && (
                <CompanyProfileView 
                  cmsData={cmsData} 
                  activeSubPage={activePage} 
                  themeId={activeTheme.id} 
                />
              )}

              {/* SECTION 8: STRUCTURAL GOVERNANCE ORG CHART (RECONSTRUCTED AS STANDALONE ROUTE) */}
              {activePage === "team" && (
                <section id="org-structure" className="py-0 min-h-[40vh] space-y-8">
                  {cmsData.teamPhotoUrl && (
                    <div className="space-y-4">
                      <div className="text-left space-y-2">
                        <span className={`text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded font-semibold inline-block ${
                          isDark 
                            ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20" 
                            : "bg-[#0073aa]/10 text-[#0073aa] border border-[#0073aa]/15"
                        }`}>
                          UNITED FOR EXCELLENCE
                        </span>
                        <h4 className={`text-xl md:text-3xl font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                          Our Global Operational Force
                        </h4>
                        <p className={`text-xs md:text-sm font-sans max-w-2xl leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                          The collective leadership and specialized administrative specialists of Asia Link Services, dedicated to zero-compromise speed and absolute ethical recruitment transparency.
                        </p>
                      </div>

                      <div className="w-full overflow-hidden rounded-3xl border border-slate-300/10 shadow-lg relative aspect-[21/9] md:aspect-[24/8] group">
                        <img 
                          src={cmsData.teamPhotoUrl} 
                          alt="Asia Link Services Team Group Photo" 
                          className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-700"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  )}

                  <div className="text-left border-l-4 border-cyan-400 pl-4 max-w-xl mb-6">
                    <span className={`text-xs uppercase tracking-widest font-mono font-semibold px-2 py-0.5 rounded border ${
                      isDark 
                        ? "text-cyan-400 bg-cyan-950/40 border-cyan-800/30" 
                        : "text-[#0073aa] bg-cyan-50 border-cyan-200"
                    }`}>
                      Elite Executive Team
                    </span>
                    <h3 className={`text-2xl md:text-3xl font-extrabold tracking-tight mt-2 ${isDark ? "text-white" : "text-slate-900"}`}>
                      Our Corporate Structure
                    </h3>
                  </div>
                  <OrgChart
                    primaryBg={activeTheme.accentColor}
                    accentText={isDark ? "text-cyan-400" : "text-[#0073aa]"}
                    cardBg={activeTheme.cardBg}
                    themeId={activeTheme.id}
                    teamMembers={cmsData.teamMembers || []}
                  />
                </section>
              )}

            </div>

          </div>
        ) : (
          /* Normal Layout for Recruitment / Sourcing Hub sub-pages */
          <>

            {activePage === "demand-detail" && selectedDemandDetail && (
              <React.Suspense fallback={
                <div className={`p-8 rounded-3xl animate-pulse flex flex-col space-y-6 ${isDark ? "bg-slate-900" : "bg-slate-100"}`}>
                  <div className="h-6 bg-slate-700/40 rounded w-1/4"></div>
                  <div className="h-10 bg-slate-700/40 rounded w-3/4"></div>
                  <div className="space-y-3 pt-4">
                    <div className="h-4 bg-slate-700/20 rounded w-full"></div>
                    <div className="h-4 bg-slate-700/20 rounded w-full"></div>
                    <div className="h-4 bg-slate-700/20 rounded w-5/6"></div>
                  </div>
                </div>
              }>
                <DemandDetailPage
                  vacancy={selectedDemandDetail}
                  isDark={isDark}
                  theme={activeTheme}
                  onBack={() => navigateToPage("demands")}
                />
              </React.Suspense>
            )}

            {/* SECTION 5: REGISTERED ACTIVE OVERSEAS CAREERS */}
            {activePage === "demands" && (
              <>
                <section id="demands" className="pt-2">
                  {/* Responsive grid: 3-column jobs on left, 1-column sidebar on right for desktop */}
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
                    
                    {/* Left: Careers Listings */}
                    <div className="lg:col-span-3 space-y-6">
                      {/* Left-aligned Premium Section Header */}
                      <div className="space-y-3 pb-3">
                        <span className={`text-xs uppercase tracking-widest font-mono font-extrabold px-3 py-1 rounded-full border inline-block ${
                          isDark 
                            ? "text-cyan-400 bg-cyan-950/40 border-cyan-800/30" 
                            : "text-[#0073aa] bg-cyan-50 border-cyan-200"
                        }`}>
                          Licensed Demand Letters
                        </span>
                        <h3 className={`text-3xl md:text-4.5xl font-black tracking-tight ${
                          isDark ? "text-white" : "text-slate-900"
                        }`}>
                          Active Job Recs & Quotas
                        </h3>
                        <p className={`text-xs md:text-sm leading-relaxed max-w-2xl ${
                          isDark ? "text-slate-400" : "text-slate-655"
                        }`}>
                          Genuine global labor quotas authorized by the Department of Foreign Employment. Click "Apply Now" to index your profile.
                        </p>
                      </div>

                      {filteredCareers.length === 0 ? (
                        <div className="text-center py-12 space-y-4 border border-dashed border-slate-300 dark:border-slate-800 rounded-3xl p-8">
                          <p className={`text-sm font-semibold ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                            No career openings matched your search terms.
                          </p>
                          <button
                            onClick={() => setCareerSearchText("")}
                            className={`text-xs px-4 py-2 font-bold rounded-lg transition-colors inline-block cursor-pointer ${
                              isDark 
                                ? "bg-cyan-500/10 text-cyan-400 border border-cyan-400/20 hover:bg-cyan-500/20" 
                                : "bg-cyan-50 text-[#0073aa] border border-cyan-200 hover:bg-cyan-100"
                            }`}
                          >
                            Reset Search
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {filteredCareers.map((vac, idx) => {
                            const isEven = idx % 2 === 0;
                            
                            // Country-specific design badges & borders
                            const countryTheme = (() => {
                              const loc = (vac.location || "").toUpperCase();
                              if (loc.includes("KSA") || loc.includes("SAUDI")) {
                                  return {
                                    bg: "bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border-emerald-500/20",
                                    dot: "bg-emerald-500",
                                    label: "Saudi Arabia (KSA)"
                                  };
                              } else if (loc.includes("UAE") || loc.includes("DUBAI") || loc.includes("EMIRATES")) {
                                  return {
                                    bg: "bg-cyan-500/10 text-cyan-500 dark:text-cyan-400 border-cyan-500/20",
                                    dot: "bg-cyan-500",
                                    label: "United Arab Emirates"
                                  };
                              } else if (loc.includes("QATAR")) {
                                  return {
                                    bg: "bg-rose-500/10 text-rose-500 dark:text-rose-400 border-rose-500/20",
                                    dot: "bg-rose-500",
                                    label: "Qatar"
                                  };
                              } else if (loc.includes("JAPAN")) {
                                  return {
                                    bg: "bg-red-500/10 text-red-500 dark:text-red-400 border-red-500/20",
                                    dot: "bg-red-500",
                                    label: "Japan (JITCO)"
                                  };
                              } else {
                                  return {
                                    bg: "bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 border-indigo-500/20",
                                    dot: "bg-indigo-500",
                                    label: vac.location
                                  };
                              }
                            })();

                            // Dual background styling for listed demands
                            const cardBgClass = isDark
                              ? isEven
                                ? "bg-gradient-to-br from-[#0b172a]/95 via-[#060e1c]/95 to-[#03060c]/98 border-[#132c4e]/70 hover:border-[#1e467d] hover:shadow-[0_15px_30px_-5px_rgba(12,25,44,0.45)]"
                                : "bg-gradient-to-br from-[#180f27]/95 via-[#0d0716]/95 to-[#06030a]/98 border-[#3d1a5c]/70 hover:border-[#5a2789] hover:shadow-[0_15px_30px_-5px_rgba(24,15,39,0.45)]"
                              : isEven
                                ? "bg-gradient-to-br from-[#f2f8ff] via-[#e8f3ff] to-[#dbebff] border-[#b0d2fa] hover:border-[#7fb6f8] hover:shadow-[0_15px_30px_-5px_rgba(0,115,170,0.12)]"
                                : "bg-gradient-to-br from-[#fffaf1] via-[#f7ebd4] to-[#eddcc0] border-[#e3ca9f] hover:border-[#cfaa70] hover:shadow-[0_15px_30px_-5px_rgba(191,144,0,0.12)]";

                            return (
                              <div
                                key={vac.id}
                                className={`p-6 md:p-7 rounded-3xl border flex flex-col justify-between space-y-6 hover:scale-[1.015] transition-all duration-300 ${cardBgClass}`}
                              >
                                <div className="space-y-5">
                                  {/* Top Meta Section */}
                                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-500/10">
                                    <div>
                                      <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                                        <span className={`inline-block text-[9px] font-mono font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${
                                          isDark 
                                            ? "bg-slate-950/80 text-cyan-400 border-slate-800" 
                                            : "bg-white text-[#0073aa] border-slate-200"
                                        }`}>
                                          LT No: {vac.recruitmentQuotaCode || "Approved"}
                                        </span>
                                        {vac.demandLetterUrl && (
                                          <span className="inline-block text-[9px] px-2 py-0.5 rounded font-mono font-black border bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border-emerald-500/20">
                                            Verified Demand Letter
                                          </span>
                                        )}
                                      </div>
                                      <h4 className={`text-lg md:text-xl font-black tracking-tight leading-snug ${
                                        isDark ? "text-white" : "text-slate-950"
                                      }`}>
                                        {vac.title}
                                      </h4>
                                      <p className={`text-xs font-semibold mt-1 flex items-center gap-1.5 ${
                                        isDark ? "text-slate-400" : "text-slate-600"
                                      }`}>
                                        <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                        <span>{vac.companyName}</span>
                                      </p>
                                    </div>

                                    <div className="sm:text-right shrink-0">
                                      <span className={`inline-flex items-center gap-1.5 text-xs font-mono font-extrabold px-3 py-1.5 rounded-xl border ${countryTheme.bg}`}>
                                        <span className={`w-2 h-2 rounded-full ${countryTheme.dot} animate-pulse`} />
                                        <span>{countryTheme.label}</span>
                                      </span>
                                    </div>
                                  </div>

                                  {/* Key Metrics Grid */}
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    <div className={`p-3 rounded-2xl border text-center flex flex-col justify-center ${
                                      isDark ? "bg-slate-950/50 border-slate-900/70" : "bg-white/80 border-slate-200/80"
                                    }`}>
                                      <span className={`text-[9px] uppercase font-bold block tracking-wider ${
                                        isDark ? "text-slate-500" : "text-slate-450"
                                      }`}>Male Seats</span>
                                      <span className={`text-sm font-black mt-0.5 block ${
                                        isDark ? "text-white" : "text-slate-800"
                                      }`}>
                                        {vac.positionsMale && vac.positionsMale > 0 ? vac.positionsMale : "N/A"}
                                      </span>
                                    </div>

                                    <div className={`p-3 rounded-2xl border text-center flex flex-col justify-center ${
                                      isDark ? "bg-slate-950/50 border-slate-900/70" : "bg-white/80 border-slate-200/80"
                                    }`}>
                                      <span className={`text-[9px] uppercase font-bold block tracking-wider ${
                                        isDark ? "text-slate-500" : "text-slate-450"
                                      }`}>Female Seats</span>
                                      <span className={`text-sm font-black mt-0.5 block ${
                                        isDark ? "text-white" : "text-slate-800"
                                      }`}>
                                        {vac.positionsFemale && vac.positionsFemale > 0 ? vac.positionsFemale : "N/A"}
                                      </span>
                                    </div>

                                    <div className={`p-3 rounded-2xl border text-center flex flex-col justify-center ${
                                      isDark ? "bg-slate-950/50 border-slate-900/70" : "bg-white/80 border-slate-200/80"
                                    }`}>
                                      <span className={`text-[9px] uppercase font-bold block tracking-wider ${
                                        isDark ? "text-slate-500" : "text-slate-450"
                                      }`}>Salary</span>
                                      <span className="text-sm font-black mt-0.5 block text-amber-505 dark:text-amber-400">
                                        {getMinMaxSalary(vac)}
                                      </span>
                                    </div>

                                    <div className={`p-3 rounded-2xl border text-center flex flex-col justify-center ${
                                      isDark ? "bg-slate-950/50 border-slate-900/70" : "bg-white/80 border-slate-200/80"
                                    }`}>
                                      <span className={`text-[9px] uppercase font-bold block tracking-wider ${
                                        isDark ? "text-slate-500" : "text-slate-450"
                                      }`}>Duration</span>
                                      <span className={`text-sm font-black mt-0.5 block ${
                                        isDark ? "text-white" : "text-slate-800"
                                      }`}>
                                        {formatContractValidity(vac.duration || "2 Years")}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Standard Compliance details list */}
                                  <div className={`space-y-1.5 text-xs font-sans ${
                                    isDark ? "text-slate-400" : "text-slate-655"
                                  }`}>
                                    <div className="flex items-center gap-2">
                                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                                      <p>Weekly Duty Scheme: <span className={`font-semibold ${isDark ? "text-slate-200" : "text-slate-850"}`}>{formatDutyScheme(vac.workingHours, vac.workingDays)}</span></p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                                      <p>Food &amp; Welfare: <span className={`font-semibold ${isDark ? "text-slate-200" : "text-slate-850"}`}>{vac.foodAllowance || "Provided by Employer"}</span></p>
                                    </div>
                                    {vac.requiredDocuments && vac.requiredDocuments.length > 0 && (
                                      <div className="flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                                        <p>Required papers: <span className={`font-medium ${isDark ? "text-slate-350" : "text-slate-600"}`}>{vac.requiredDocuments.join(", ")}</span></p>
                                      </div>
                                    )}
                                  </div>

                                  {/* Share Suite */}
                                  <div className="pt-3 border-t border-dashed border-slate-500/10 flex flex-wrap items-center justify-between gap-2">
                                    <span className={`text-[10px] font-bold tracking-wider uppercase flex items-center gap-1 shrink-0 ${isDark ? "text-slate-500" : "text-slate-450"}`}>
                                      <Share2 className="w-3.5 h-3.5 text-cyan-500" />
                                      <span>Direct Share:</span>
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      {/* Copy Link */}
                                      <button
                                        type="button"
                                        onClick={() => handleCopyDemandLink(vac)}
                                        className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-all active:scale-95 cursor-pointer ${
                                          copiedVacancyId === vac.id
                                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-extrabold"
                                            : isDark
                                              ? "bg-slate-900 border-slate-800 hover:bg-slate-800 text-slate-300"
                                              : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                                        }`}
                                        title="Copy Link to Clipboard"
                                      >
                                        {copiedVacancyId === vac.id ? (
                                          <>
                                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                                            <span>Copied!</span>
                                          </>
                                        ) : (
                                          <>
                                            <Link className="w-3.5 h-3.5" />
                                            <span>Copy Link</span>
                                          </>
                                        )}
                                      </button>

                                      {/* Facebook */}
                                      <a
                                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${window.location.origin}${window.location.pathname}#/demand/${generateSlug(vac.title)}`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`p-1.5 rounded-lg border transition-all active:scale-95 flex items-center justify-center ${
                                          isDark
                                            ? "bg-slate-900 border-slate-800 hover:bg-slate-800 hover:text-blue-400 text-slate-450"
                                            : "bg-white border-slate-200 hover:bg-slate-50 hover:text-blue-600 text-slate-550"
                                        }`}
                                        title="Share on Facebook"
                                      >
                                        <Facebook className="w-3.5 h-3.5" />
                                      </a>

                                      {/* Twitter */}
                                      <a
                                        href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(`${window.location.origin}${window.location.pathname}#/demand/${generateSlug(vac.title)}`)}&text=${encodeURIComponent(`Job Opening: ${vac.title} at ${vac.companyName}`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`p-1.5 rounded-lg border transition-all active:scale-95 flex items-center justify-center ${
                                          isDark
                                            ? "bg-slate-900 border-slate-800 hover:bg-slate-800 hover:text-sky-450 text-slate-450"
                                            : "bg-white border-slate-200 hover:bg-slate-50 hover:text-sky-500 text-slate-500"
                                        }`}
                                        title="Share on Twitter"
                                      >
                                        <Twitter className="w-3.5 h-3.5" />
                                      </a>

                                      {/* WhatsApp */}
                                      <a
                                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Job Opening: ${vac.title} at ${vac.companyName} - ${window.location.origin}${window.location.pathname}#/demand/${generateSlug(vac.title)}`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`p-1.5 rounded-lg border transition-all active:scale-95 flex items-center justify-center ${
                                          isDark
                                            ? "bg-slate-900 border-slate-800 hover:bg-slate-800 hover:text-emerald-400 text-slate-450"
                                            : "bg-white border-slate-200 hover:bg-slate-50 hover:text-emerald-600 text-slate-550"
                                        }`}
                                        title="Share on WhatsApp"
                                      >
                                        <MessageCircle className="w-3.5 h-3.5" />
                                      </a>
                                    </div>
                                  </div>
                                </div>

                                {/* Card Footer Actions */}
                                <div className={`pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                  isDark ? "border-slate-900" : "border-slate-100"
                                }`}>
                                  {vac.demandLetterUrl ? (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewDemandLetter(vac)}
                                      className={`text-[11px] font-bold px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors border cursor-pointer ${
                                        isDark 
                                          ? "border-slate-800 text-slate-300 bg-slate-950/45 hover:bg-slate-900 hover:text-white" 
                                          : "border-slate-205 text-slate-700 bg-slate-50/50 hover:bg-slate-100"
                                      }`}
                                    >
                                      <Image className="w-4 h-4 text-cyan-500 shrink-0" />
                                      <span>View Demand Letter</span>
                                    </button>
                                  ) : (
                                    <span className={`text-[10px] italic ${isDark ? "text-slate-500" : "text-slate-450"}`}>
                                      *Verified official placement quota
                                    </span>
                                  )}
                                  <button
                                    onClick={() => {
                                      setSelectedDemandDetail(vac);
                                      navigateToPage("demand-detail", generateSlug(vac.title));
                                    }}
                                    className="bg-[#0073aa] hover:bg-[#006292] text-white text-xs font-black px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg active:scale-95 cursor-pointer shrink-0"
                                  >
                                    <span>Apply &amp; Details</span>
                                    <ArrowRight className="w-4 h-4 text-white" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Right: Beautiful Sidebar Section with Search, Subscribe, Top Demands, Top Categories (Frozen Sticky) */}
                    <aside className={`lg:col-span-1 rounded-3xl p-5 lg:sticky lg:top-28 lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto h-auto lg:self-start backdrop-blur-xl space-y-6 shadow-2xl border ${
                      isDark 
                        ? "bg-slate-950/80 border-slate-900/60" 
                        : "bg-white border-slate-200"
                    }`}>
                      
                      {/* Search & Filter widget */}
                      <div>
                        <h4 className={`text-xs font-black uppercase tracking-wider mb-3 ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                          Refine Quotas Search
                        </h4>
                        <div className="relative">
                          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
                          <input
                            type="text"
                            value={careerSearchText}
                            onChange={(e) => setCareerSearchText(e.target.value)}
                            placeholder="Type title, company, country..."
                            className={`w-full pl-9 pr-8 py-2 rounded-xl border text-xs font-semibold outline-none focus:ring-1 transition-all ${
                              isDark 
                                ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-400 focus:ring-cyan-400/30" 
                                : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#0073aa] focus:ring-[#0073aa]/20"
                            }`}
                          />
                          {careerSearchText && (
                            <button
                              onClick={() => setCareerSearchText("")}
                              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Labor Sourcing alerts subscription console */}
                      <div className="border-t border-dashed border-slate-200 dark:border-slate-800/60 pt-5">
                        <div className="flex items-center gap-1.5 mb-2.5">
                          <Mail className="w-4 h-4 text-cyan-500 animate-pulse" />
                          <h4 className={`text-xs font-black uppercase tracking-widest ${isDark ? "text-cyan-400" : "text-[#0073aa]"}`}>
                            Demand Alerts Subscription
                          </h4>
                        </div>
                        <p className={`text-[11px] leading-relaxed mb-4 ${isDark ? "text-slate-450" : "text-slate-600"}`}>
                          Receive instant, automated emails whenever fresh licensed demand letters matching these categories are approved and listed.
                        </p>
                        <form onSubmit={handleSubscribe} className="space-y-2">
                          <input
                            type="email"
                            required
                            placeholder="Enter your email address..."
                            value={subscribeEmail}
                            onChange={(e) => setSubscribeEmail(e.target.value)}
                            className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold outline-none transition-all ${
                              isDark 
                                ? "bg-slate-900 border-slate-800 text-white placeholder-slate-550 focus:border-cyan-400" 
                                : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#0073aa]"
                            }`}
                          />
                          <button
                            type="submit"
                            disabled={subscribeLoading}
                            className={`w-full text-white text-[11px] font-black tracking-wider uppercase py-2 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95 flex items-center justify-center gap-2 cursor-pointer ${
                              alreadySubscribedEmail && alreadySubscribedEmail.trim().toLowerCase() === subscribeEmail.trim().toLowerCase()
                                ? "bg-amber-600 hover:bg-amber-700"
                                : "bg-[#e31e24] hover:bg-[#c1151a]"
                            }`}
                          >
                            {subscribeLoading ? (
                              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : alreadySubscribedEmail && alreadySubscribedEmail.trim().toLowerCase() === subscribeEmail.trim().toLowerCase() ? (
                              <span>Unsubscribe</span>
                            ) : (
                              <span>Subscribe For Alerts</span>
                            )}
                          </button>
                        </form>
                        {subscribeMsg.text && (
                          <div className={`mt-3 p-2.5 rounded-lg text-[10px] font-mono border text-center leading-relaxed ${
                            subscribeMsg.type === "success"
                              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                              : "bg-red-500/10 border-red-500/20 text-red-500"
                          }`}>
                            {subscribeMsg.text}
                          </div>
                        )}
                      </div>

                      {/* Top 5 demands by size */}
                      <div className="border-t border-dashed border-slate-200 dark:border-slate-800/60 pt-5">
                        <div className="flex items-center gap-1.5 mb-3">
                          <TrendingUp className="w-3.5 h-3.5 text-[#e31e24]" />
                          <h4 className={`text-xs font-black uppercase tracking-wider ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                            Top 5 Demand Quotas
                          </h4>
                        </div>
                        <div className="space-y-2">
                          {topDemands.map((vac) => {
                            const seats = (vac.positionsMale || 0) + (vac.positionsFemale || 0);
                            return (
                              <button
                                key={vac.id}
                                onClick={() => {
                                  setSelectedDemandDetail(vac);
                                  navigateToPage("demand-detail", generateSlug(vac.title));
                                }}
                                className={`w-full p-2 rounded-xl border border-transparent hover:border-slate-800/20 dark:hover:border-slate-800 hover:bg-slate-500/5 transition-all text-left flex items-center justify-between gap-2.5`}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className={`text-[11px] font-bold truncate ${isDark ? "text-slate-200" : "text-slate-850"}`}>
                                    {vac.title}
                                  </p>
                                  <p className="text-[9px] text-slate-450 font-mono truncate">{vac.companyName}</p>
                                </div>
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-black shrink-0 bg-red-500/10 text-[#e31e24] border border-red-500/20">
                                  {seats} Seats
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Top 5 categories */}
                      <div className="border-t border-dashed border-slate-200 dark:border-slate-800/60 pt-5">
                        <div className="flex items-center gap-1.5 mb-3">
                          <Layers className="w-3.5 h-3.5 text-cyan-500" />
                          <h4 className={`text-xs font-black uppercase tracking-wider ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                            Top Active Roles
                          </h4>
                        </div>
                        <div className="space-y-1">
                          {topCategories.map((cat, idx) => (
                            <button
                              key={idx}
                              onClick={() => setCareerSearchText(cat.name)}
                              className={`w-full p-2 rounded-xl border border-transparent hover:border-slate-800/20 dark:hover:border-slate-800 hover:bg-slate-500/5 transition-all text-left flex items-center justify-between text-[11px]`}
                            >
                              <span className={`font-semibold truncate flex-1 mr-1 ${isDark ? "text-slate-300" : "text-slate-750"}`}>
                                {cat.name}
                              </span>
                              <span className="text-[9px] font-mono text-slate-450 shrink-0">
                                {cat.count} Quotas
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                    </aside>
                  </div>
                </section>
                <span className={`block h-px bg-gradient-to-r from-transparent to-transparent ${
                  isDark ? "via-slate-800/60" : "via-slate-200/80"
                }`}></span>
              </>
            )}



            {/* CONTACT US INTERACTIVE PAGE VIEW WITH CORRESPONDENCE TERMINAL */}
            {activePage === "contact" && (
              <>
                <section id="contact-us-page-view" className="space-y-8">
                  <ContactView cmsData={cmsData} theme={activeTheme} />
                </section>
              </>
            )}

            {/* OFFICIAL COMPLIANCE NOTICES PAGE VIEW */}
            {activePage === "notices" && (
              <>
                <section id="notices-archive-page-view" className="space-y-8">
                  <NoticesView notices={noticesList} isDark={isDark} theme={activeTheme} />
                </section>
              </>
            )}

            {/* CORPORATE SERVICES PAGE VIEW */}
            {activePage === "services" && (
              <>
                <section id="services-page-view" className="space-y-8">
                  <ServicesView isDark={isDark} theme={activeTheme} cmsData={cmsData} />
                </section>
              </>
            )}

            {/* CORPORATE GALLERY PAGE VIEW */}
            {activePage === "gallery" && (
              <>
                <section id="gallery-page-view" className="space-y-8 animate-fadeIn">
                  <GalleryView gallery={cmsData.gallery || []} isDark={isDark} theme={activeTheme} />
                </section>
              </>
            )}
          </>
        )}

        {/* HOMEPAGE DYNAMICS UNDER THE HERO SECTION */}
        {activePage === "home" && (
          <div className="space-y-0">
            
            {/* 1. Split Section: Active Careers (Left) & Notice Board (Right) */}
            <motion.section 
              id="careers-notice-split-section" 
              className="scroll-mt-28 py-10 sm:py-16"
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-8">
                
                {/* Left: Active Careers List (7 columns) */}
                <div className="lg:col-span-7 flex flex-col justify-between space-y-5 sm:space-y-6" id="careers-side-section">
                  <div className={`p-4 xs:p-6 rounded-2xl xs:rounded-3xl border ${activeTheme.cardBg} flex-1 flex flex-col justify-between space-y-5 sm:space-y-6 relative overflow-hidden backdrop-blur-md`}>
                    <div className="absolute top-0 left-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none"></div>
                    
                    <div className="flex items-center justify-between border-b pb-4 border-slate-200/40 dark:border-slate-800/60">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-xl border ${
                          isDark ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-400" : "bg-cyan-100 border-cyan-200 text-[#0073aa]"
                        }`}>
                          <Briefcase className="w-5 h-5 font-bold" />
                        </div>
                        <div>
                          <h3 className={`text-xs xs:text-sm md:text-base font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                            Active Careers
                          </h3>
                          <p className={`text-[9px] xs:text-[10px] mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                            Ministry-approved physical vacancies & demand letters
                          </p>
                        </div>
                      </div>
                      <span className={`text-[8px] xs:text-[9px] md:text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded border inline-block shrink-0 ${
                        isDark ? "bg-cyan-400/10 border-cyan-400/20 text-cyan-400" : "bg-cyan-50 border-cyan-200 text-[#0073aa]"
                      }`}>
                        {cmsData.vacancies.filter(v => v.active).length} Jobs
                      </span>
                    </div>

                    <div className="space-y-3.5 divide-y divide-slate-150/40 dark:divide-slate-800/50 flex-1">
                      {cmsData.vacancies.filter(v => v.active).slice(0, 5).map((vac, idx) => (
                        <div key={vac.id} className={`pt-3.5 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group/item transition-all duration-300`}>
                          <div className="space-y-1.5 max-w-md">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {vac.recruitmentQuotaCode && (
                                <span className={`text-[8px] md:text-[9px] font-mono px-1.5 py-0.5 rounded border leading-none ${
                                  isDark ? "bg-slate-950 text-cyan-400 border-slate-900" : "bg-slate-100/90 text-[#0073aa] border-slate-200"
                                }`}>
                                  {vac.recruitmentQuotaCode}
                                </span>
                              )}
                              <span className={`text-[8px] md:text-[9px] font-semibold px-1.5 py-0.5 rounded-full ${
                                isDark ? "bg-amber-400/10 text-amber-400" : "bg-amber-55 text-amber-800 border border-amber-205/60"
                              }`}>
                                {vac.location}
                              </span>
                            </div>
                            <h4 className={`text-xs xs:text-sm font-black leading-snug group-hover/item:text-cyan-500 transition-colors ${
                              isDark ? "text-white" : "text-slate-900"
                            }`}>
                              {vac.title}
                            </h4>
                            <p className={`text-[10px] md:text-[11px] leading-none ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                              {vac.companyName}
                            </p>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-slate-100/15 dark:border-slate-800/20">
                            <div className="text-left sm:text-right font-sans">
                              <span className={`text-xs block font-bold ${isDark ? "text-amber-400" : "text-amber-700"}`}>
                                {vac.salary}
                              </span>
                              <span className={`text-[9px] block ${isDark ? "text-slate-500" : "text-slate-450"}`}>
                                {vac.positionsMale + vac.positionsFemale} Seats
                              </span>
                            </div>
                            {vac.demandLetterUrl && (
                              <button
                                type="button"
                                title="View demand letter attachment"
                                onClick={() => setPreviewDemandLetter(vac)}
                                className={`p-2 rounded-xl border transition-all active:scale-95 shrink-0 cursor-pointer ${
                                  isDark 
                                    ? "border-slate-800 text-slate-300 hover:bg-slate-900 hover:text-white" 
                                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                <Image className="w-3.5 h-3.5 text-cyan-500" />
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setSelectedDemandDetail(vac);
                                navigateToPage("demand-detail", generateSlug(vac.title));
                              }}
                              className="px-3.5 py-2 rounded-xl text-[10px] font-bold bg-[#0073aa] hover:bg-[#006292] text-white flex items-center gap-1 transition-all active:scale-95 shrink-0 cursor-pointer"
                            >
                              <span>More Info</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-200/40 dark:border-slate-800/60">
                      <button
                        onClick={() => navigateToPage("demands")}
                        className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl text-xs font-black transition-all text-white bg-[#0073aa] hover:bg-[#006292] flex items-center gap-1.5"
                      >
                        <span>Full Sourcing Hub</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right: Notice Board List (5 columns) */}
                <div className="lg:col-span-5 flex flex-col justify-between space-y-5 sm:space-y-6" id="notice-side-section">
                  <div className={`p-4 xs:p-6 rounded-2xl xs:rounded-3xl border ${activeTheme.cardBg} flex-1 flex flex-col justify-between space-y-5 sm:space-y-6 relative overflow-hidden backdrop-blur-md`}>
                    <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none"></div>

                    <div className="flex items-center justify-between border-b pb-4 border-slate-200/40 dark:border-slate-800/60">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-xl border ${
                          isDark ? "bg-amber-500/10 border-amber-500/20 text-amber-500" : "bg-amber-100 border-amber-200 text-amber-600"
                        }`}>
                          <Sparkles className="w-5 h-5 font-bold" />
                        </div>
                        <div>
                          <h3 className={`text-xs xs:text-sm md:text-base font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                            Official Notices
                          </h3>
                          <p className={`text-[9px] xs:text-[10px] mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                            Regulations & compliance declarations
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 flex-1">
                      {noticesList.slice(0, 5).map((notice) => {
                        const iconMap: Record<string, any> = {
                          "n-1": ShieldCheck,
                          "n-2": UserCheck,
                          "n-3": Landmark,
                          "n-4": BookOpen,
                          "n-5": FileCheck,
                          "n-6": Shield,
                          "n-7": PlaneTakeoff,
                          "n-8": Lock,
                          "n-9": Award,
                        };
                        const NoticeIcon = iconMap[notice.id] || Sparkles;
                        return (
                          <div 
                            key={notice.id} 
                            onClick={() => setSelectedNoticeDetail(notice)}
                            className={`flex gap-3 text-xs leading-relaxed group cursor-pointer p-2.5 -mx-2.5 rounded-xl transition-all duration-200 ${
                              isDark ? "hover:bg-white/5" : "hover:bg-slate-50/80 shadow-2xs hover:shadow-xs"
                            }`}
                            title="Click to view full governance directive details"
                          >
                            <div className={`p-1.5 h-7 w-7 rounded-lg border shrink-0 flex items-center justify-center ${notice.color}`}>
                              <NoticeIcon className="w-4 h-4 font-bold" />
                            </div>
                            <div className="space-y-0.5 flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className={`font-extrabold text-xs leading-snug ${isDark ? "text-white" : "text-[#111827]"} group-hover:text-amber-500 transition-colors`}>
                                  {notice.title}
                                </h4>
                                <span className={`text-[8px] font-mono leading-none px-1 rounded-full border ${
                                  isDark ? "bg-slate-950 text-slate-500 border-slate-900" : "bg-slate-50 text-slate-450 border-slate-200"
                                }`}>
                                  {notice.tag}
                                </span>
                              </div>
                              <p className={`text-[11px] leading-relaxed line-clamp-2 ${isDark ? "text-slate-400" : "text-slate-650"}`}>
                                {notice.description}
                              </p>
                              <span className="text-[9px] text-[#e31e24] font-bold inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity mt-1">
                                Read full notice <ArrowRight className="w-2.5 h-2.5 group-hover:translate-x-0.5 transition-transform" />
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-3 border-t border-slate-200/40 dark:border-slate-800/60">
                      <button
                        onClick={() => navigateToPage("notices")}
                        className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-black transition-all border block text-center ${
                          isDark 
                            ? "bg-slate-950 hover:bg-slate-900 border-slate-800 text-slate-200" 
                            : "bg-white hover:bg-slate-50 border-slate-200 text-slate-705 shadow-xs"
                        }`}
                      >
                        Browse Compliance Hub
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </motion.section>
            
            <span className={`block h-px bg-gradient-to-r from-transparent to-transparent ${isDark ? 'via-slate-800/60' : 'via-slate-200/80'}`}></span>

            {/* Corporate Heritage Section - Relocated to Home page per User Request */}
            <motion.section 
              id="heritage-section" 
              className="scroll-mt-28 min-h-screen flex flex-col justify-center py-12 sm:py-16 md:py-20 lg:py-24 space-y-8"
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Premium Heading Group */}
              <div className="text-center max-w-3xl mx-auto">
                <span className={`text-xs uppercase tracking-widest font-mono font-bold px-2.5 py-1 rounded border inline-block ${
                  isDark 
                    ? "text-[#e31e24] bg-red-950/20 border-red-900/30" 
                    : "text-[#e31e24] bg-red-50 border-red-200"
                }`}>
                  Corporate Identity & Heritage
                </span>
                <h3 className={`text-2xl md:text-3.5xl font-black tracking-tight mt-3 ${
                  isDark ? "text-white" : "text-slate-900"
                }`}>
                  {cmsData?.ethicalBenchmark?.title || "The Benchmark of Ethical Sourced Mobilization"}
                </h3>
                <p className={`text-xs md:text-sm mt-3 leading-relaxed max-w-2xl mx-auto ${
                  isDark ? "text-slate-400" : "text-slate-600"
                }`}>
                  {cmsData?.ethicalBenchmark?.description || `Matched vetting solutions since ${establishedYear}. Govern and operate under license numbers authorized by Ministry of Labour, Employment and Social Security, Nepal.`}
                </p>
              </div>

              {/* Operational Stats Grid (Fills section width perfectly, 2 columns on mobile) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 w-full">
                {(cmsData?.ethicalBenchmark?.stats && cmsData.ethicalBenchmark.stats.length > 0
                  ? cmsData.ethicalBenchmark.stats
                  : [
                      { val: `${new Date().getFullYear() - establishedYear}+`, label: "Years of Excellence", desc: `Established in ${establishedYear}`, highlightColor: "text-[#e31e24]" },
                      { val: "98%", label: "Success Rate", desc: "Visa & Deployment accuracy", highlightColor: "text-emerald-500 font-extrabold" },
                      { val: "25k+", label: "Professionals Placed", desc: "Across primary indices", highlightColor: "text-[#0073aa]" },
                      { val: "12+", label: "Sovereign Countries", desc: "Global trade routes", highlightColor: "text-[#0073aa]" }
                    ]
                ).map(stat => {
                  if (stat.label?.toLowerCase().includes("years of excellence") || stat.desc?.toLowerCase().includes("established")) {
                    return {
                      ...stat,
                      val: `${new Date().getFullYear() - establishedYear}+`,
                      label: "Years of Excellence",
                      desc: `Established in ${establishedYear}`
                    };
                  }
                  return stat;
                }).map((stat, i) => (
                  <div 
                    key={i} 
                    className={`p-4 sm:p-6 rounded-xl sm:rounded-2xl border transition-all hover:-translate-y-1 hover:shadow-md w-full ${
                      isDark 
                        ? "bg-slate-900/50 border-slate-800/60 hover:border-[#e31e24]/30" 
                        : "bg-white border-slate-205 hover:border-[#e31e24]/20 shadow-sm"
                    }`}
                  >
                    <AnimatedCounter value={stat.val} highlightColor={stat.highlightColor} />
                    <span className={`text-xs sm:text-sm font-bold block mt-2.5 leading-snug ${isDark ? "text-slate-200" : "text-slate-800"}`}>{stat.label}</span>
                    <span className={`text-[10px] sm:text-xs block mt-1 ${isDark ? "text-slate-500" : "text-slate-450"}`}>{stat.desc}</span>
                  </div>
                ))}
              </div>
            </motion.section>

            <span className={`block h-px bg-gradient-to-r from-transparent to-transparent ${isDark ? 'via-slate-800/60' : 'via-slate-200/80'}`}></span>

            {/* 2. Sectors We Supply Section */}
            <motion.section 
              id="sectors-section" 
              className={`scroll-mt-28 min-h-screen flex flex-col justify-center p-6 sm:p-8 md:p-12 lg:p-16 rounded-[2.5rem] border relative overflow-hidden transition-colors duration-300 ${
                isDark 
                  ? "bg-slate-900/20 border-slate-800 shadow-[0_8px_30px_rgba(0,0,0,0.2)]" 
                  : "bg-gradient-to-br from-slate-50/95 via-slate-100/40 to-slate-50/70 border-slate-200/80 shadow-[0_8px_30px_rgba(15,23,42,0.02)]"
              }`}
              initial={{ opacity: 0, scale: 0.98, y: 35 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Decorative background overlay circles */}
              <div className={`absolute -left-28 -top-28 w-96 h-96 rounded-full blur-3xl pointer-events-none transition-colors duration-300 ${
                isDark ? "bg-slate-800/10" : "bg-slate-200/30"
              }`}></div>
              <div className={`absolute -right-28 -bottom-28 w-96 h-96 rounded-full blur-3xl pointer-events-none transition-colors duration-300 ${
                isDark ? "bg-slate-800/10" : "bg-slate-200/20"
              }`}></div>
              
              <div className="text-center max-w-xl mx-auto mb-10 relative z-10">
                <span className={`text-[11px] uppercase tracking-widest font-mono font-bold px-3.5 py-1.5 rounded-full border shadow-sm ${
                  isDark ? "bg-slate-900/60 border-slate-800 text-cyan-400" : "bg-white border-slate-200 text-[#0073aa]"
                }`}>
                  Sectors We Supply
                </span>
                <h3 className={`text-2xl md:text-3.5xl font-black tracking-tight mt-3 ${
                  isDark ? "text-white" : "text-slate-900"
                }`}>
                  Occupational Specializations
                </h3>
                <p className={`text-xs md:text-sm mt-3 leading-relaxed ${
                  isDark ? "text-slate-400" : "text-slate-650"
                }`}>
                  Browse the comprehensive list of 10 industry classifications we source, fully tested under strict vocational protocols.
                </p>
              </div>

              <div className="relative z-10">
                <CategoriesView groups={cmsData.categoryGroups} cardBg={activeTheme.cardBg} themeId={activeTheme.id} />
              </div>
            </motion.section>

            <span className={`block h-px bg-gradient-to-r from-transparent to-transparent ${isDark ? 'via-slate-800/60' : 'via-slate-200/80'}`}></span>

            {/* 3. Selection Mode Section */}
            <motion.section 
              id="selection-section" 
              className="scroll-mt-28 min-h-screen flex flex-col justify-center py-12 sm:py-16 md:py-20 lg:py-24"
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            >
              
              {/* Recruitment Timeline Sub-block */}
              <div className="space-y-6">
                <div className="text-center max-w-xl mx-auto">
                  <span className={`text-xs uppercase tracking-widest font-mono font-semibold px-2.5 py-1 rounded-full border ${
                    isDark 
                      ? "bg-cyan-950/40 border-cyan-800/30 text-cyan-500" 
                      : "bg-cyan-50 border-cyan-205 text-cyan-700"
                  }`}>
                    Deployment Workflow
                  </span>
                  <h3 className={`text-2xl md:text-3.5xl font-extrabold tracking-tight mt-3 ${
                    isDark ? "text-white" : "text-slate-900"
                  }`}>
                    {cmsData?.sourcingProcedures?.title || "Sourcing & Orientation Procedures"}
                  </h3>
                  <p className={`text-xs md:text-sm mt-2 ${
                    isDark ? "text-slate-400" : "text-slate-650"
                  }`}>
                    {cmsData?.sourcingProcedures?.description || "Our comprehensive 9-step recruitment workflow ensures absolute compliance with Saudi, UAE, Qatar, and Japanese state rules."}
                  </p>
                </div>

                {/* Auto-adjusting centered layout for selection steps */}
                <div className="flex flex-wrap justify-center gap-4 md:gap-6">
                  {cmsData.selectionSteps.map((step) => (
                    <div
                      key={step.id}
                      className={`p-4 xs:p-5 rounded-xl xs:rounded-2xl border flex gap-3.5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg group w-full sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] flex-grow max-w-[420px] ${
                        isDark 
                          ? "bg-slate-950/50 border-slate-900 hover:border-slate-800" 
                          : "bg-white shadow-sm border-slate-205 hover:border-cyan-500/30"
                      }`}
                    >
                      <div className={`font-mono text-xl xs:text-2xl font-black transition-colors shrink-0 ${
                        isDark ? "text-cyan-500/40 group-hover:text-cyan-400" : "text-cyan-600/30 group-hover:text-cyan-650"
                      }`}>
                        {step.order < 10 ? `0${step.order}` : step.order}
                      </div>
                      <div className="space-y-1.5">
                        <h4 className={`font-black text-[12px] xs:text-sm lg:text-[15px] tracking-wide uppercase leading-snug group-hover:text-amber-500 transition-colors font-sans ${
                          isDark ? "text-white" : "text-slate-800"
                        }`}>
                          {step.title}
                        </h4>
                        <p className={`text-[11px] xs:text-[12.5px] lg:text-[13.5px] leading-relaxed font-sans ${
                          isDark ? "text-gray-300 font-medium" : "text-slate-700 font-semibold"
                        }`}>
                          {step.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <span className={`block h-px w-full my-12 bg-gradient-to-r from-transparent via-slate-200/50 to-transparent ${isDark ? 'via-slate-800/40' : 'via-slate-200/60'}`}></span>

                {/* Why Partner With Us Section */}
                <WhyPartnerWithUs isDark={isDark} cmsData={cmsData} />
              </div>
            </motion.section>

            <span className={`block h-px bg-gradient-to-r from-transparent to-transparent ${isDark ? 'via-slate-800/60' : 'via-slate-200/80'}`}></span>

            {/* 4. Our Prestigious International Partners Section */}
            <motion.section 
              id="partners-section" 
              className="space-y-6 scroll-mt-28 min-h-screen flex flex-col justify-center py-12 sm:py-16 md:py-20 lg:py-24"
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="text-center max-w-xl mx-auto mb-5">
                <span className={`text-xs uppercase tracking-widest font-mono font-semibold px-2.5 py-1 rounded-full border ${
                  isDark 
                    ? "bg-cyan-950/40 border-cyan-800/30 text-cyan-400" 
                    : "bg-cyan-50 border-cyan-205 text-cyan-750"
                }`}>
                  Global Affiliates
                </span>
                <h3 className={`text-2xl md:text-3.5xl font-extrabold tracking-tight mt-3 ${
                  isDark ? "text-white" : "text-slate-900"
                }`}>
                  Our Prestigious International Partners
                </h3>
                <p className={`text-xs md:text-sm mt-2 ${
                  isDark ? "text-slate-400" : "text-slate-650"
                }`}>
                  Trusted by elite corporate employers across GCC countries and the Asia Pacific region.
                </p>
              </div>

              {/* Premium Interactive Grid of Affiliate Partners with Logo / Website / Hover effects (Centered flex wrap layout) */}
              {(() => {
                const clientsList = cmsData.clients || [];
                const row1 = clientsList.filter((_, idx) => idx % 5 === 0);
                const row2 = clientsList.filter((_, idx) => idx % 5 === 1);
                const row3 = clientsList.filter((_, idx) => idx % 5 === 2);
                const row4 = clientsList.filter((_, idx) => idx % 5 === 3);
                const row5 = clientsList.filter((_, idx) => idx % 5 === 4);

                const repeatRow = (arr: typeof clientsList) => {
                  if (!arr || arr.length === 0) return [];
                  let repeated = [...arr];
                  while (repeated.length < 15) {
                    repeated = [...repeated, ...arr];
                  }
                  return [...repeated, ...repeated, ...repeated];
                };

                const repeatedRow1 = repeatRow(row1);
                const repeatedRow2 = repeatRow(row2);
                const repeatedRow3 = repeatRow(row3);
                const repeatedRow4 = repeatRow(row4);
                const repeatedRow5 = repeatRow(row5);

                const renderRow = (repeatedRow: typeof clientsList, animationClass: string, rowKey: string) => {
                  if (repeatedRow.length === 0) return null;
                  return (
                    <div className="flex overflow-hidden w-full">
                      <div className={`${animationClass} flex gap-2.5 pr-2.5`}>
                        {repeatedRow.map((cli, idx) => (
                          <a
                            key={`${rowKey}-${cli.id}-${idx}`}
                            href={cli.website || undefined}
                            target={cli.website ? "_blank" : undefined}
                            rel="noopener noreferrer"
                            className={`flex-shrink-0 w-32 h-22 p-1 rounded-xl border transition-all duration-300 flex items-center justify-center group hover:shadow-md relative overflow-hidden ${
                              isDark 
                                ? "bg-slate-900/40 border-slate-850 hover:border-[#e31e24]/40 hover:bg-slate-900/60" 
                                : "bg-white border-slate-200/95 hover:border-[#0073aa]/40 shadow-xs hover:bg-slate-50/40"
                            }`}
                          >
                            <div className="w-full h-full rounded-lg overflow-hidden flex items-center justify-center bg-white p-1 transition-transform duration-300 group-hover:scale-105">
                              {cli.logoUrl ? (
                                <img 
                                  src={cli.logoUrl} 
                                  alt={cli.name} 
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center p-1 bg-gradient-to-br from-slate-50 to-slate-150 text-slate-500 rounded-md">
                                  <span className="font-black font-mono text-base uppercase leading-none">{cli.name[0]}</span>
                                  <span className="text-[7px] font-bold uppercase tracking-wider line-clamp-1 mt-0.5 text-slate-600 px-0.5">{cli.name}</span>
                                </div>
                              )}
                            </div>

                            <div className="absolute inset-0 bg-slate-950/95 p-1.5 flex flex-col justify-center items-center opacity-0 group-hover:opacity-100 transition-all duration-300 text-center space-y-0.5">
                              <h4 className="text-[9px] font-black tracking-tight uppercase line-clamp-1 text-white leading-tight">
                                {cli.name}
                              </h4>
                              {cli.industry && (
                                <p className="text-[7px] font-mono leading-none text-cyan-400 tracking-wider uppercase">
                                  {cli.industry}
                                </p>
                              )}
                              {cli.description && (
                                <p className="text-[8px] text-slate-350 leading-tight font-sans line-clamp-2 pt-0.5">
                                  {cli.description}
                                </p>
                              )}
                              {cli.website && (
                                <span className="text-[7.5px] font-mono text-rose-400 dark:text-cyan-400 underline pt-0.5">Visit Website</span>
                              )}
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  );
                };

                return clientsList.length > 0 ? (
                  <div className="space-y-2.5 overflow-hidden w-full relative py-2 marquee-container">
                    {/* Left & Right gradient shadow overlays for faded edges */}
                    <div className={`absolute inset-y-0 left-0 w-20 md:w-36 bg-gradient-to-r ${isDark ? 'from-slate-950 via-slate-950/40 to-transparent' : 'from-slate-50 via-slate-50/40 to-transparent'} z-10 pointer-events-none`} />
                    <div className={`absolute inset-y-0 right-0 w-20 md:w-36 bg-gradient-to-l ${isDark ? 'from-slate-950 via-slate-950/40 to-transparent' : 'from-slate-50 via-slate-50/40 to-transparent'} z-10 pointer-events-none`} />

                    {renderRow(repeatedRow1, "animate-marquee-left-slow", "r1")}
                    {renderRow(repeatedRow2, "animate-marquee-right-slow", "r2")}
                    {renderRow(repeatedRow3, "animate-marquee-left-slow", "r3")}
                    {renderRow(repeatedRow4, "animate-marquee-right-slow", "r4")}
                    {renderRow(repeatedRow5, "animate-marquee-left-slow", "r5")}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className={`text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}>No prestigious partners listed yet.</p>
                  </div>
                );
              })()}
            </motion.section>
            
          </div>
        )}

      </main>

      {/* FOOTER AREA */}
      {activePage !== "admin" && (
        <footer className={`${activeTheme.footerBg} ${currentThemeId === 'dark' ? 'text-slate-400 border-slate-900' : 'text-slate-600 border-slate-200'} border-t pt-16 pb-12 px-4 md:px-6 transition-all duration-300 relative overflow-hidden`}>

        {/* Five-Column Layout Grids (Auto-adjusting column layout) */}
        <div className="max-w-full lg:px-12 xl:px-16 mx-auto grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-8 pb-12 items-start">
          
          {/* COLUMN 1: CORPORATE BIG LOGO */}
          <div className="space-y-4">
            <div 
              className="flex items-center hover:opacity-90 transition-opacity cursor-pointer group" 
              onClick={() => {
                navigateToPage("home");
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              {cmsData.logoUrl ? (
                <img 
                  src={cmsData.logoUrl}
                  alt="Asia Link Services Pvt. Ltd."
                  className="w-full max-w-[170px] h-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex flex-col select-none">
                  <div className="inline-flex items-center">
                    <span className="text-xs font-mono font-black px-3 py-1 bg-slate-800 text-slate-300 rounded border border-slate-700 uppercase tracking-[0.15em]">
                      LOGO
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* COLUMN 2: CORPORATE MANDATE TEXT */}
          <div className="space-y-3">
            <p className={`text-xs md:text-sm leading-relaxed font-sans ${isDark ? 'text-slate-300' : 'text-slate-755'}`}>
              Establishment certified in professional, transparent and compliant human resource recruitment and international mobilization. Matching Nepalese brilliance with corporate demands worldwide since {establishedYear}.
            </p>
          </div>

          {/* COLUMN 3: QUICK LINKS */}
          <div className="space-y-5">
            <h4 className={`text-sm font-mono font-extrabold uppercase tracking-[0.15em] ${
              isDark ? 'text-cyan-400' : 'text-slate-900'
            }`}>
              Quick Links
            </h4>
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => navigateToPage("demands")} 
                className={`text-left text-xs font-bold font-sans flex items-center gap-2 transition-colors cursor-pointer group ${
                  isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-600 hover:text-cyan-600'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5 text-cyan-500/70 group-hover:scale-110 transition-transform" />
                <span>Careers & Demand Letters</span>
              </button>

              <button 
                onClick={() => navigateToPage("notices")} 
                className={`text-left text-xs font-bold font-sans flex items-center gap-2 transition-colors cursor-pointer group ${
                  isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-600 hover:text-cyan-600'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-500/70 group-hover:scale-110 transition-transform" />
                <span>Regulations & Notices Board</span>
              </button>

              <button 
                onClick={() => setIsPrivacyOpen(true)} 
                className={`text-left text-xs font-bold font-sans flex items-center gap-2 transition-colors cursor-pointer group ${
                  isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-600 hover:text-cyan-600'
                }`}
              >
                <Lock className="w-3.5 h-3.5 text-cyan-500/70 group-hover:scale-110 transition-transform" />
                <span>Privacy & Policy</span>
              </button>
              
              <button 
                onClick={() => setIsTermsOpen(true)} 
                className={`text-left text-xs font-bold font-sans flex items-center gap-2 transition-colors cursor-pointer group ${
                  isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-600 hover:text-cyan-600'
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-cyan-500/70 group-hover:scale-110 transition-transform" />
                <span>Terms & Condition</span>
              </button>
            </div>
          </div>

          {/* COLUMN 4: STATE REGULATORY PORTALS */}
          <div className="space-y-5">
            <h4 className={`text-sm font-mono font-extrabold uppercase tracking-[0.15em] ${
              isDark ? 'text-cyan-400' : 'text-slate-900'
            }`}>
              State Regulatory Portals
            </h4>
            <div className="flex flex-col gap-3">
              <a 
                href="https://www.dofe.gov.np" 
                target="_blank" 
                rel="noopener noreferrer" 
                className={`flex items-center gap-2 transition-colors group text-xs ${
                  isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-600 hover:text-cyan-600'
                }`}
              >
                <Landmark className="w-3.5 h-3.5 text-cyan-500/70 group-hover:scale-110 transition-transform" />
                <span className="font-sans font-medium">Dept of Foreign Employment (DOFE)</span>
              </a>
              <a 
                href="https://nafea.org.np" 
                target="_blank" 
                rel="noopener noreferrer" 
                className={`flex items-center gap-2 transition-colors group text-xs ${
                  isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-600 hover:text-cyan-600'
                }`}
              >
                <Globe className="w-3.5 h-3.5 text-cyan-500/70 group-hover:scale-110 transition-transform" />
                <span className="font-sans font-medium">NAFEA Recruitment Registry</span>
              </a>
              <a 
                href="https://moha.gov.np" 
                target="_blank" 
                rel="noopener noreferrer" 
                className={`flex items-center gap-2 transition-colors group text-xs ${
                  isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-600 hover:text-cyan-600'
                }`}
              >
                <Lock className="w-3.5 h-3.5 text-cyan-500/70 group-hover:scale-110 transition-transform" />
                <span className="font-sans font-medium">Ministry of Home Affairs Portal</span>
              </a>
              <a 
                href="https://www.nepalpolice.gov.np" 
                target="_blank" 
                rel="noopener noreferrer" 
                className={`flex items-center gap-2 transition-colors group text-xs ${
                  isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-600 hover:text-cyan-600'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 text-cyan-500/70 group-hover:scale-110 transition-transform" />
                <span className="font-sans font-medium">Police Clearance Verification</span>
              </a>
            </div>
          </div>

          {/* COLUMN 5: CSR & OPERATIONS (NEW COLUMN MOVED TO END of FOOTER) */}
          <div className="space-y-4">
            <h4 className={`text-sm font-mono font-extrabold uppercase tracking-[0.15em] ${
              isDark ? 'text-cyan-400' : 'text-slate-900'
            }`}>
              CSR & Operations
            </h4>
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => setIsCsrOpen(true)} 
                className={`text-left text-xs font-bold font-sans flex items-center gap-2 transition-all cursor-pointer group ${
                  isDark ? 'text-slate-400 hover:text-cyan-400' : 'text-emerald-700 hover:text-emerald-900'
                }`}
              >
                <Heart className="w-3.5 h-3.5 text-emerald-500/80 group-hover:scale-110 transition-transform" />
                <span className="underline underline-offset-2 hover:decoration-2">Corporate Social Responsibility (CSR)</span>
              </button>

              <div className={`p-3 rounded-2xl border flex flex-col gap-1 ${
                isDark ? 'bg-slate-900/60 border-slate-850' : 'bg-slate-50 border-slate-150'
              }`}>
                <span className="text-[9px] font-mono uppercase text-[#e31e24] font-extrabold tracking-wider">
                  Office Hours
                </span>
                <p className={`text-xs font-semibold leading-relaxed font-sans ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {cmsData.officeHours?.days || "Sunday to Friday"} <br />
                  <span className={`text-[11px] block font-mono font-extrabold mt-0.5 ${isDark ? 'text-cyan-400' : 'text-slate-600'}`}>
                    {cmsData.officeHours?.hours || "9:00 AM – 5:00 PM"}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* COLUMN 6: MOBILE APP SECTION */}
          <div className="space-y-4">
            <h4 className={`text-sm font-mono font-extrabold uppercase tracking-[0.15em] ${
              isDark ? 'text-cyan-400' : 'text-slate-900'
            }`}>
              Mobile Application
            </h4>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2 pt-1">
                {/* Google Play */}
                <button
                  onClick={() => handleAppButtonClick("android")}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
                    isDark 
                      ? 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-white hover:bg-slate-900' 
                      : 'bg-slate-50 border-slate-150 hover:border-slate-250 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Play className="w-4 h-4 text-emerald-500 shrink-0 fill-emerald-500" />
                  <div>
                    <div className="text-[9px] text-slate-500 font-mono uppercase tracking-wider leading-none">Get it on</div>
                    <div className="text-xs font-extrabold leading-none mt-1">Google Play</div>
                  </div>
                </button>

                {/* App Store */}
                <button
                  onClick={() => handleAppButtonClick("ios")}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
                    isDark 
                      ? 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-white hover:bg-slate-900' 
                      : 'bg-slate-50 border-slate-150 hover:border-slate-250 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Apple className="w-4 h-4 text-slate-400 shrink-0 fill-slate-400" />
                  <div>
                    <div className="text-[9px] text-slate-500 font-mono uppercase tracking-wider leading-none">Download on the</div>
                    <div className="text-xs font-extrabold leading-none mt-1">App Store</div>
                  </div>
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom copyright line, credits and certification branding elements */}
        <div className={`max-w-full lg:px-12 xl:px-16 mx-auto border-t ${
          currentThemeId === 'dark' ? 'border-slate-900/60' : 'border-slate-200'
        } mt-8 pt-8 flex flex-col lg:flex-row items-center justify-between gap-6 text-[12px] font-mono text-slate-500`}>
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left gap-2.5">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <span className="font-semibold text-slate-600 dark:text-slate-400">
                © {establishedYear} - {new Date().getFullYear()}{" "}
                <button
                  onClick={() => navigateToPage("home")}
                  className={`hover:underline font-extrabold cursor-pointer inline transition-all ${
                    currentThemeId === "dark" 
                      ? "text-[#5ce1e6] hover:text-cyan-300" 
                      : "text-[#0073aa] hover:text-cyan-800"
                  }`}
                >
                  {STATIC_COMPANY_META.title}
                </button>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                All rights reserved.
              </span>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center justify-center lg:justify-end gap-1 text-[11px] sm:text-xs">
            <span className="text-slate-400 dark:text-slate-500">Designed and <button onClick={() => navigateToPage("admin")} className="font-normal border-none outline-none focus:outline-none p-0 bg-transparent text-inherit hover:text-slate-600 dark:hover:text-slate-400 transition-colors cursor-default select-none">Developed</button> by</span>{" "}
            <a 
              href="https://bhupalbhattarai.com.np" 
              target="_blank" 
              rel="noopener noreferrer" 
              className={`font-black tracking-wide underline transition-all duration-200 hover:-translate-y-0.5 inline-block ${
                currentThemeId === "dark" 
                  ? "text-cyan-400 hover:text-cyan-300" 
                  : "text-[#0073aa] hover:text-[#006292]"
              }`}
            >
              Bhupal Bhattarai
            </a>
          </div>
        </div>
      </footer>
      )}

      {/* SCROLL TO TOP FLOATING BUTTON */}
      <AnimatePresence>
        {showScrollTop && activePage !== "admin" && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            className="fixed bottom-6 right-6 z-40"
          >
            <button
              onClick={scrollToTop}
              className={`p-3.5 rounded-full shadow-2xl transition-all cursor-pointer flex items-center justify-center hover:scale-110 active:scale-95 ${
                currentThemeId === 'dark'
                  ? 'bg-sky-500 hover:bg-sky-600 text-white shadow-sky-500/25'
                  : 'bg-red-600 hover:bg-red-700 text-white shadow-red-600/25'
              }`}
              title="Scroll back to top"
            >
              <ArrowUp className="w-5 h-5 stroke-[2.5]" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* IMMERSIVE DEMAND LETTER ATTACHMENT PREVIEW MODAL */}
      <AnimatePresence>
        {previewDemandLetter && (
          <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className={`w-full max-w-3xl rounded-3xl border overflow-hidden shadow-2xl flex flex-col max-h-[90vh] ${
                isDark ? "bg-slate-950 border-slate-850" : "bg-white border-slate-200"
              }`}
            >
              {/* Modal Header */}
              <div className={`p-5 border-b flex items-center justify-between shrink-0 ${
                isDark ? "border-slate-850 bg-slate-900/40" : "border-slate-100 bg-slate-50"
              }`}>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono font-black uppercase text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Official Demand Letter
                    </span>
                    {previewDemandLetter.recruitmentQuotaCode && (
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                        isDark ? "bg-slate-900 text-cyan-400 border-slate-800" : "bg-slate-100 text-[#0073aa] border-slate-205"
                      }`}>
                        LT. No: {previewDemandLetter.recruitmentQuotaCode}
                      </span>
                    )}
                  </div>
                  <h3 className={`text-base font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-955"}`}>
                    {previewDemandLetter.title}
                  </h3>
                  <p className={`text-xs font-semibold ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                    Employing Corporate Brand: {previewDemandLetter.companyName}
                  </p>
                </div>
                <button
                  onClick={() => setPreviewDemandLetter(null)}
                  className={`p-2 rounded-xl border transition-all cursor-pointer ${
                    isDark 
                      ? "border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900" 
                      : "border-slate-205 text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                  title="Close Preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Image Preview Container */}
              <div className={`flex-1 p-6 overflow-y-auto flex items-center justify-center min-h-[300px] ${
                isDark ? "bg-slate-950" : "bg-slate-50/50"
              }`}>
                {previewDemandLetter.demandLetterUrl ? (
                  <div className="relative max-w-full max-h-[55vh] flex items-center justify-center rounded-2xl overflow-hidden border border-slate-500/10 shadow-lg">
                    <img
                      referrerPolicy="no-referrer"
                      src={previewDemandLetter.demandLetterUrl}
                      alt={`Demand Letter for ${previewDemandLetter.title}`}
                      className="max-w-full max-h-[55vh] object-contain rounded-2xl"
                    />
                  </div>
                ) : (
                  <div className={`py-12 border-2 border-dashed rounded-2xl text-center space-y-2.5 flex-1 flex flex-col items-center justify-center h-full w-full max-w-md ${
                    isDark ? "border-slate-800 bg-slate-900/10" : "border-slate-205 bg-slate-50/50"
                  }`}>
                    <ShieldAlert className="w-8 h-8 text-amber-500 mx-auto" />
                    <div>
                      <p className={`text-xs font-bold ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                        Physical demand letter scan not attached.
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Quota approval code verified digitally under Nepal Government regulations.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className={`p-4 border-t flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0 ${
                isDark ? "border-slate-850 bg-slate-900/20" : "border-slate-100 bg-slate-50"
              }`}>
                <span className="text-[10px] text-slate-400 italic font-medium">
                  * All attachments are government approved Nepal Ministry of Labor documents.
                </span>
                <div className="flex gap-2 w-full sm:w-auto justify-end">
                  {previewDemandLetter.demandLetterUrl && (
                    <a
                      href={previewDemandLetter.demandLetterUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center justify-center gap-1.5 w-full sm:w-auto ${
                        isDark 
                          ? "border-slate-800 text-slate-300 hover:bg-slate-900 hover:text-white" 
                          : "border-slate-205 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <Eye className="w-4 h-4 text-cyan-500" />
                      <span>Open Full Size</span>
                    </a>
                  )}
                  <button
                    onClick={() => setPreviewDemandLetter(null)}
                    className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#e31e24] hover:bg-red-700 transition-colors w-full sm:w-auto cursor-pointer"
                  >
                    Close Preview
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* INTERACTIVE APPLICANT FORMS MODAL WITH RESUME FILE ATTACHMENTS */}
      <AnimatePresence>
        {selectedVacancyForApply && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-xl w-full relative space-y-6"
            >
              <button
                onClick={() => { setSelectedVacancyForApply(null); setUploadedResume(null); setApplicationSuccess(false); setApplicationError(""); }}
                className="absolute top-4 right-4 text-slate-400 hover:text-white hover:bg-white/5 p-1.5 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              {applicationSuccess ? (
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center space-y-5 py-6"
                >
                  <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20">
                    <Check className="w-8 h-8 animate-bounce" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-white tracking-tight">
                      Application Sent!
                    </h3>
                    <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                      Your document packet for <span className="text-amber-400 font-bold">{selectedVacancyForApply.title}</span> has been stored securely in our sourcing index database. Asia Link Services recruitment executives will review your profile shortly.
                    </p>
                  </div>
                  <button
                    onClick={() => { setSelectedVacancyForApply(null); setUploadedResume(null); setApplicationSuccess(false); setApplicationError(""); }}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs md:text-sm py-3 rounded-xl transition-all shadow-lg text-center cursor-pointer"
                  >
                    Got It, Thank You!
                  </button>
                </motion.div>
              ) : (
                <>
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono uppercase text-cyan-400 font-bold">
                      {selectedVacancyForApply.location} Rec Scheme
                    </span>
                    <h3 className="text-xl font-extrabold text-[#ffffff] tracking-tight">
                      Application for {selectedVacancyForApply.title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Submitting to: <span className="text-gray-200">{selectedVacancyForApply.companyName}</span>
                    </p>
                  </div>

                  {applicationError && (
                    <div className="p-3 bg-red-950/25 border border-red-500/20 rounded-xl text-red-400 text-xs font-semibold text-center">
                      {applicationError}
                    </div>
                  )}

                  <form onSubmit={submitApplication} className="space-y-4">
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase text-slate-400">Applicant Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Thapa"
                      value={applicantForm.fullName}
                      onChange={(e) => setApplicantForm({ ...applicantForm, fullName: e.target.value })}
                      className="w-full bg-[#12161b] text-xs border border-slate-800 rounded-xl p-3 text-white placeholder-slate-500 outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase text-slate-400">Contact Number (Nepal)</label>
                    <input
                      type="tel"
                      required
                      placeholder="+977-980..."
                      value={applicantForm.phone}
                      onChange={(e) => setApplicantForm({ ...applicantForm, phone: e.target.value })}
                      className="w-full bg-[#12161b] text-xs border border-slate-800 rounded-xl p-3 text-white placeholder-slate-500 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase text-slate-400">Your Home Province</label>
                    <select
                      value={applicantForm.nepalHomeProvince}
                      onChange={(e) => setApplicantForm({ ...applicantForm, nepalHomeProvince: e.target.value })}
                      className="w-full bg-[#12161b] text-xs border border-slate-800 rounded-xl p-3 text-white outline-none font-sans"
                    >
                      {NEPAL_PROVINCES.map((prov) => (
                        <option key={prov} value={prov} className="bg-slate-900">{prov}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase text-slate-400">Experience (Years)</label>
                    <input
                      type="number"
                      value={applicantForm.experienceYears}
                      onChange={(e) => setApplicantForm({ ...applicantForm, experienceYears: e.target.value })}
                      className="w-full bg-[#12161b] text-xs border border-slate-800 rounded-xl p-3 text-white outline-none"
                    />
                  </div>
                </div>

                {/* DRAG AND DROP Resume Uploader UI */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase text-slate-400">Attach Verified CV / Passport Scan</label>
                  <div
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-2xl p-4 text-center transition-all ${
                      isDragActive
                        ? "border-amber-400 bg-amber-450/5 text-amber-500"
                        : uploadedResume
                          ? "border-emerald-500 bg-emerald-500/5"
                          : "border-slate-800 hover:border-slate-700 bg-slate-950/20"
                    }`}
                  >
                    <input
                      id="resume-file-picker"
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    
                    <label htmlFor="resume-file-picker" className="cursor-pointer space-y-1.5 block">
                      <Upload className={`w-6 h-6 mx-auto ${uploadedResume ? "text-emerald-400" : "text-slate-500"}`} />
                      
                      {uploadedResume ? (
                        <div>
                          <p className="text-xs text-emerald-400 font-bold">File Attached Successfully :</p>
                          <p className="text-[10px] text-gray-300 italic">{uploadedResume.name}</p>
                        </div>
                      ) : (
                        <div>
                          <p className="text-xs text-gray-300 font-bold">
                            Drag & Drop your Resume here, or <span className="text-cyan-400 underline">browse computer</span>
                          </p>
                          <p className="text-[9px] text-slate-500">Supports PDF or DOCX up to 10MB</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase text-slate-400">Bio remarks or Training details</label>
                  <textarea
                    rows={2}
                    placeholder="Briefly state your trade specialization, e.g. certified finishing carpenter from AKH academy."
                    value={applicantForm.message}
                    onChange={(e) => setApplicantForm({ ...applicantForm, message: e.target.value })}
                    className="w-full bg-[#12161b] text-xs border border-slate-800 rounded-xl p-3 text-white placeholder-slate-500 outline-none resize-none font-sans"
                  />
                </div>

                <button
                  type="submit"
                  disabled={applicationSubmitted}
                  className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black text-xs md:text-sm py-3 rounded-xl transition-all shadow-lg text-center"
                >
                  {applicationSubmitted ? "Sending secure application packet..." : "Submit Profile & CV to Asia Link"}
                </button>
              </form>
                </>
              )}
            </motion.div>
          </div>
        )}

        {showAppMaintenancePopup && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`rounded-3xl p-6 md:p-8 max-w-md w-full relative space-y-6 shadow-2xl border text-center transition-colors ${
                isDark 
                  ? "bg-slate-900 border-slate-800 text-slate-300" 
                  : "bg-white border-slate-200 text-slate-650"
              }`}
            >
              <button
                onClick={() => setShowAppMaintenancePopup(false)}
                className={`absolute top-4 right-4 p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isDark ? "text-slate-400 hover:text-white hover:bg-white/5" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex justify-center pt-4">
                <div className="p-4 bg-amber-500/10 rounded-full border border-amber-500/20">
                  <Smartphone className="w-12 h-12 text-amber-500 animate-pulse" />
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-mono uppercase text-[#e31e24] font-extrabold tracking-wider">
                  Mobile App Alert
                </span>
                <h3 className={`text-xl font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  Application Under Maintenance
                </h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                  We are currently polishing and testing our brand-new mobile app experience for a seamless release. 
                  Please check back soon to download the direct installation package or link!
                </p>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setShowAppMaintenancePopup(false)}
                  className="w-full py-2.5 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Acknowledge
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {isPrivacyOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`rounded-3xl p-6 md:p-8 max-w-2xl w-full relative space-y-6 shadow-2xl border transition-colors ${
                isDark 
                  ? "bg-slate-900 border-slate-800 text-slate-300" 
                  : "bg-white border-slate-200 text-slate-650"
              }`}
            >
              <button
                onClick={() => setIsPrivacyOpen(false)}
                className={`absolute top-4 right-4 p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isDark ? "text-slate-400 hover:text-white hover:bg-white/5" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              <div className={`space-y-1 pb-2 border-b ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                <span className="text-[10px] font-mono uppercase text-[#e31e24] font-extrabold">
                  Corporate Policy Protocol
                </span>
                <h3 className={`text-xl font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  Privacy & Policy
                </h3>
                <p className={`text-[10px] font-mono ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                  Effective Date: {cmsData.privacyPolicy?.effectiveDate || "June 16, 2026"} | Document ID: {cmsData.privacyPolicy?.documentId || "AL-POL-2026-04"}
                </p>
              </div>

              <div className={`space-y-4 text-xs max-h-[350px] overflow-y-auto pr-2 scrollbar-thin ${isDark ? "scrollbar-thumb-slate-800" : "scrollbar-thumb-slate-200"}`}>
                {cmsData.privacyPolicy?.text ? (
                  cmsData.privacyPolicy.text.split(/\n\s*\n/).map((para, pIdx) => (
                    <p key={pIdx} className="leading-relaxed whitespace-pre-line">
                      {para.trim()}
                    </p>
                  ))
                ) : cmsData.privacyPolicy?.sections?.map((section, sIdx) => (
                  <p key={sIdx} className="leading-relaxed">
                    <strong className={isDark ? "text-white" : "text-slate-900"}>{section.title}</strong> <br />
                    {section.content}
                  </p>
                )) || (
                  <p className="leading-relaxed">No privacy policies configured.</p>
                )}
              </div>

              <div className={`pt-4 border-t flex justify-end ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                <button
                  onClick={() => setIsPrivacyOpen(false)}
                  className={`font-bold text-xs py-2.5 px-5 rounded-xl transition-all cursor-pointer ${
                    isDark ? "bg-slate-800 hover:bg-slate-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                  }`}
                >
                  Close & Acknowledge
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {isTermsOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`rounded-3xl p-6 md:p-8 max-w-2xl w-full relative space-y-6 shadow-2xl border transition-colors ${
                isDark 
                  ? "bg-slate-900 border-slate-800 text-slate-300" 
                  : "bg-white border-slate-200 text-slate-650"
              }`}
            >
              <button
                onClick={() => setIsTermsOpen(false)}
                className={`absolute top-4 right-4 p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isDark ? "text-slate-400 hover:text-white hover:bg-white/5" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              <div className={`space-y-1 pb-2 border-b ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                <span className="text-[10px] font-mono uppercase text-[#e31e24] font-extrabold">
                  Corporate Sourcing Covenant
                </span>
                <h3 className={`text-xl font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  Terms & Condition
                </h3>
                <p className={`text-[10px] font-mono ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                  Effective Date: {cmsData.termsConditions?.effectiveDate || "June 16, 2026"} | Document ID: {cmsData.termsConditions?.documentId || "AL-TOS-2026-09"}
                </p>
              </div>

              <div className={`space-y-4 text-xs max-h-[350px] overflow-y-auto pr-2 scrollbar-thin ${isDark ? "scrollbar-thumb-slate-800" : "scrollbar-thumb-slate-200"}`}>
                {cmsData.termsConditions?.text ? (
                  cmsData.termsConditions.text.split(/\n\s*\n/).map((para, pIdx) => (
                    <p key={pIdx} className="leading-relaxed whitespace-pre-line">
                      {para.trim()}
                    </p>
                  ))
                ) : cmsData.termsConditions?.sections?.map((section, sIdx) => (
                  <p key={sIdx} className="leading-relaxed">
                    <strong className={isDark ? "text-white" : "text-slate-900"}>{section.title}</strong> <br />
                    {section.content}
                  </p>
                )) || (
                  <p className="leading-relaxed">No terms & conditions configured.</p>
                )}
              </div>

              <div className={`pt-4 border-t flex justify-end ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                <button
                  onClick={() => setIsTermsOpen(false)}
                  className={`font-bold text-xs py-2.5 px-5 rounded-xl transition-all cursor-pointer ${
                    isDark ? "bg-slate-800 hover:bg-slate-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                  }`}
                >
                  Accept & Complete
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {isCsrOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`rounded-3xl p-6 md:p-8 max-w-2xl w-full relative space-y-6 shadow-2xl border transition-colors text-left ${
                isDark 
                  ? "bg-slate-900 border-slate-800 text-slate-300" 
                  : "bg-white border-slate-200 text-slate-650"
              }`}
            >
              <button
                onClick={() => setIsCsrOpen(false)}
                className={`absolute top-4 right-4 p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isDark ? "text-slate-400 hover:text-white hover:bg-white/5" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              <div className={`space-y-1 pb-2 border-b ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                <span className={`text-[10px] font-mono uppercase font-extrabold ${isDark ? "text-emerald-400" : "text-emerald-600"}`}>
                  Corporate Responsibility Covenant
                </span>
                <h3 className={`text-xl font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  {cmsData.csrContent?.title || "Corporate Social Responsibility (CSR)"}
                </h3>
                <p className={`text-[10px] font-mono ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                  {cmsData.csrContent?.subtitle || "Asia Link Services Pvt. Ltd. | Sustainable Development Commitment"}
                </p>
              </div>

              <div className={`space-y-4 text-xs max-h-[350px] overflow-y-auto pr-2 scrollbar-thin leading-relaxed text-left ${
                isDark ? "scrollbar-thumb-slate-800" : "scrollbar-thumb-slate-200"
              }`}>
                {cmsData.csrContent?.sections && cmsData.csrContent.sections.length > 0 ? (
                  cmsData.csrContent.sections.map((section, idx) => (
                    <div key={idx} className="space-y-1">
                      <strong className={isDark ? "text-white font-bold block" : "text-slate-900 font-bold block"}>
                        {section.title}
                      </strong>
                      <p className={isDark ? "text-slate-300 whitespace-pre-wrap" : "text-slate-600 whitespace-pre-wrap"}>
                        {section.content}
                      </p>
                    </div>
                  ))
                ) : (
                  <>
                    <p>
                      <strong className={isDark ? "text-white" : "text-slate-900"}>1. Ethical Recruitment & International Compliance</strong> <br />
                      Asia Link Services proudly advocates and strictly implements transparent and compliant recruitment standards. We work diligently with international partners to ensure all candidates are placed with absolute integrity, preserving fair practices and candidate welfare. We maintain complete compatibility with the Responsible Business Alliance (RBA) guidelines.
                    </p>
                    <p>
                      <strong className={isDark ? "text-white" : "text-slate-900"}>2. Community Welfare & Safe Remittance Seminars</strong> <br />
                      Our agency invests actively in local Nepalese community welfare. We regularly host free financial literacy, digital banking, and safe remittance seminars in suburban and rural provinces across Nepal. This ensures that workers can handle domestic savings security and protect their earned income.
                    </p>
                    <p>
                      <strong className={isDark ? "text-white" : "text-slate-900"}>3. Educational Opportunities & Youth Advocacy</strong> <br />
                      We provide direct support, school materials sponsorship, and professional technical vocational grants for children and dependent family members of deployed Nepalese candidates. This supports sustainable family growth and community levels in rural districts.
                    </p>
                    <p>
                      <strong className={isDark ? "text-white" : "text-slate-900"}>4. Environmental Sustainability & Green Headquarters</strong> <br />
                      At our headquarters in Bansbari, Kathmandu, we maintain environment-conscious workflows. Since 2024, our digital transformation strategy has transitioned over 85% of physical files into secure digital assets, significantly cutting local paper consumption. We also maintain energy-efficient systems to limit our carbon footprint.
                    </p>
                  </>
                )}
              </div>

              <div className={`pt-4 border-t flex justify-end ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                <button
                  onClick={() => setIsCsrOpen(false)}
                  className={`font-bold text-xs py-2.5 px-5 rounded-xl transition-all cursor-pointer ${
                    isDark ? "bg-slate-800 hover:bg-slate-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                  }`}
                >
                  Close & Dismiss
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* GOVERNANCE NOTICE DETAIL MODAL */}
        {selectedNoticeDetail && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`rounded-[2rem] p-6 md:p-8 max-w-2xl w-full relative space-y-6 shadow-2xl border transition-colors text-left ${
                isDark 
                  ? "bg-slate-900 border-slate-800 text-slate-300" 
                  : "bg-white border-slate-205 text-slate-650"
              }`}
            >
              <button
                onClick={() => setSelectedNoticeDetail(null)}
                className={`absolute top-5 right-5 p-2 rounded-xl transition-colors cursor-pointer ${
                  isDark ? "text-slate-400 hover:text-white hover:bg-white/5" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                }`}
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>

              <div className={`space-y-2 pb-4 border-b ${isDark ? "border-slate-800" : "border-slate-200/60"}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[10px] font-mono uppercase font-extrabold px-2.5 py-0.5 rounded-full border ${
                    isDark ? "bg-slate-950 text-amber-400 border-slate-900" : "bg-slate-50 text-amber-700 border-slate-200"
                  }`}>
                    {selectedNoticeDetail.tag}
                  </span>
                  {selectedNoticeDetail.date && (
                    <span className={`text-[10px] font-mono flex items-center gap-1 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                      <Calendar className="w-3.5 h-3.5 opacity-80" />
                      {new Date(selectedNoticeDetail.date).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric"
                      })}
                    </span>
                  )}
                </div>
                <h3 className={`text-xl md:text-2xl font-black tracking-tight leading-snug ${isDark ? "text-white" : "text-slate-900"}`}>
                  {selectedNoticeDetail.title}
                </h3>
              </div>

              <div className={`space-y-4 text-xs md:text-sm max-h-[400px] overflow-y-auto pr-2 scrollbar-thin leading-relaxed text-left ${
                isDark ? "scrollbar-thumb-slate-800" : "scrollbar-thumb-slate-200"
              }`}>
                {selectedNoticeDetail.imageUrl && (
                  <div className="mb-4 rounded-2xl overflow-hidden border border-slate-500/10 w-full bg-slate-900/5">
                    <img 
                      src={selectedNoticeDetail.imageUrl} 
                      alt={selectedNoticeDetail.title} 
                      className="w-full h-auto object-contain rounded-xl" 
                      referrerPolicy="no-referrer" 
                    />
                  </div>
                )}

                <p className={`${isDark ? "text-slate-250" : "text-slate-800"} text-sm md:text-base font-semibold leading-relaxed`}>
                  {selectedNoticeDetail.description}
                </p>

                <div className={`pt-4 border-t space-y-3 ${isDark ? "border-slate-800" : "border-slate-200/60"}`}>
                  <div className={`p-4 rounded-xl border flex items-start gap-3 ${
                    isDark ? "bg-slate-900/50 border-slate-800" : "bg-slate-50 border-slate-200"
                  }`}>
                    <div className="p-1 rounded-lg bg-red-500/10 text-[#e31e24] border border-[#e31e24]/10 shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-bold text-[10px] uppercase font-mono tracking-wide text-red-500">Anonymous Whistleblower Hotline</p>
                      <p className="text-[11px] leading-relaxed">Report any unauthorized service demands or requests for administrative charges directly to: <span className="font-mono font-bold text-red-500">jobasialink119@gmail.com</span></p>
                    </div>
                  </div>
                </div>
              </div>

              <div className={`pt-4 border-t flex flex-wrap justify-between items-center gap-3 ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                <button
                  onClick={() => {
                    setSelectedNoticeDetail(null);
                    navigateToPage("notices");
                  }}
                  className={`font-black text-xs py-2.5 px-4 rounded-xl transition-all border flex items-center gap-1.5 cursor-pointer ${
                    isDark 
                      ? "bg-slate-950 hover:bg-slate-900 border-slate-800 text-slate-200" 
                      : "bg-white hover:bg-slate-50 border-slate-205 text-slate-700"
                  }`}
                >
                  <span>Go to Compliance Hub</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setSelectedNoticeDetail(null)}
                  className={`font-black text-xs py-2.5 px-5 rounded-xl transition-all cursor-pointer ${
                    isDark ? "bg-slate-800 hover:bg-slate-700 text-white" : "bg-[#0073aa] hover:bg-[#006292] text-white"
                  }`}
                >
                  Close Notice Detail
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* GLOBAL CLIENT SEARCH CONSOLE */}
        {isSearchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-slate-950/80 backdrop-blur-md">
            
            {/* Backdrop click to close */}
            <div className="absolute inset-0 cursor-default" onClick={() => { setIsSearchOpen(false); setGlobalSearchQuery(""); }} />
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className={`relative w-full max-w-2xl border rounded-3xl shadow-[0_24px_64px_rgba(0,0,0,0.6)] overflow-hidden z-10 p-5 space-y-4 transition-colors ${
                isDark 
                  ? "bg-slate-950 border-slate-800 text-white" 
                  : "bg-white border-slate-200 text-slate-800"
              }`}
            >
              {/* Top search action bar */}
              <div className={`relative flex items-center border-b pb-4 ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                <Search className={`absolute left-3.5 top-2.5 w-5 h-5 ${isDark ? "text-slate-400" : "text-slate-500"}`} />
                <input
                  type="text"
                  placeholder="Query jobs, agencies, files, or site sections..."
                  className={`w-full rounded-2xl pl-11 pr-12 py-2.5 text-sm font-medium border outline-none transition-all ${
                    isDark
                      ? "bg-slate-900/60 text-white border-slate-800 focus:border-cyan-500/50 placeholder:text-slate-500"
                      : "bg-slate-50 text-slate-900 border-slate-200 focus:border-sky-500/50 placeholder:text-slate-400"
                  }`}
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  autoFocus
                />
                
                {/* Clear query or close button */}
                {globalSearchQuery ? (
                  <button
                    onClick={() => setGlobalSearchQuery("")}
                    className={`absolute right-3.5 top-2.5 p-1 rounded-md transition-all text-xs font-mono font-bold ${
                      isDark ? "text-slate-400 hover:text-white hover:bg-slate-800" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    Clear
                  </button>
                ) : (
                  <button
                    onClick={() => { setIsSearchOpen(false); setGlobalSearchQuery(""); }}
                    className={`absolute right-3.5 top-2.5 p-1 rounded-md transition-all text-xs font-mono font-bold ${
                      isDark ? "text-slate-400 hover:text-white hover:bg-slate-800" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    ESC
                  </button>
                )}
              </div>

              {/* Dynamic scrollable results panel */}
              <div className={`max-h-[380px] overflow-y-auto pr-1 space-y-4 scrollbar-thin ${isDark ? "scrollbar-thumb-slate-800" : "scrollbar-thumb-slate-200"}`}>
                {!globalSearchQuery.trim() ? (
                  <div className="py-8 text-center space-y-2">
                    <p className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-500"}`}>Try typing something to query the Asia Link Database...</p>
                    <div className="flex flex-wrap gap-2 justify-center pt-2">
                      {["HVAC", "Driver", "Saudi", "Japan", "License", "Team", "Contact"].map((term) => (
                        <button
                          key={term}
                          onClick={() => setGlobalSearchQuery(term)}
                          className={`px-3 py-1 border rounded-lg text-[11px] font-mono transition-all cursor-pointer ${
                            isDark
                              ? "bg-slate-900 border-slate-800 text-cyan-400 hover:border-cyan-500/40 hover:bg-cyan-950/10"
                              : "bg-slate-100 border-slate-200 text-sky-600 hover:border-sky-400/40 hover:bg-sky-50"
                          }`}
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className={`py-12 text-center text-xs space-y-1 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                    <p className={`font-semibold ${isDark ? "text-slate-300" : "text-slate-800"}`}>No records matched your search query</p>
                    <p className="text-[10px]">Verify spellings or try other keywords like "Medical", "Hotel", or "UAE".</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Pages section */}
                    {searchResults.filter(r => r.type === "page").length > 0 && (
                      <div className="space-y-2">
                        <h4 className={`text-[10px] font-mono uppercase tracking-widest font-bold px-1 ${isDark ? "text-slate-500" : "text-slate-400"}`}>Pages & Sections</h4>
                        <div className="grid grid-cols-1 gap-1.5">
                          {searchResults.filter(r => r.type === "page").map((res, i) => (
                            <button
                              key={i}
                              onClick={res.action}
                              className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start gap-3 group ${
                                isDark
                                  ? "bg-slate-900/30 hover:bg-slate-900 border-slate-850 hover:border-slate-750"
                                  : "bg-slate-50 hover:bg-slate-100/80 border-slate-100/80 hover:border-slate-200"
                              }`}
                            >
                              <Info className="w-4 h-4 text-[#e31e24] mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                              <div>
                                <h5 className={`text-xs font-bold transition-colors ${isDark ? "text-white group-hover:text-cyan-400" : "text-slate-800 group-hover:text-sky-600"}`}>{res.title}</h5>
                                <p className={`text-[10px] line-clamp-1 mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>{res.subtitle}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Careers segment */}
                    {searchResults.filter(r => r.type === "job").length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-mono uppercase tracking-widest text-[#e31e24] font-bold px-1">Active Career Openings</h4>
                        <div className="grid grid-cols-1 gap-1.5">
                          {searchResults.filter(r => r.type === "job").map((res, i) => (
                            <button
                              key={i}
                              onClick={res.action}
                              className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start gap-3 group ${
                                isDark
                                  ? "bg-slate-950/30 hover:bg-slate-900 border-slate-850 hover:border-[#e31e24]/30"
                                  : "bg-white hover:bg-slate-50 border-slate-150 hover:border-[#e31e24]/30 shadow-xs"
                              }`}
                            >
                              <Briefcase className="w-4 h-4 text-cyan-400 mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                              <div>
                                <h5 className={`text-xs font-bold transition-colors ${isDark ? "text-white group-hover:text-[#e31e24]" : "text-slate-800 group-hover:text-[#e31e24]"}`}>{res.title}</h5>
                                <p className={`text-[10px] line-clamp-1 mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>{res.subtitle}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Sectors segment */}
                    {searchResults.filter(r => r.type === "sector").length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-mono uppercase tracking-widest text-cyan-500 font-bold px-1">Occupational Sectors</h4>
                        <div className="grid grid-cols-1 gap-1.5">
                          {searchResults.filter(r => r.type === "sector").map((res, i) => (
                            <button
                              key={i}
                              onClick={res.action}
                              className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start gap-3 group ${
                                isDark
                                  ? "bg-slate-900/30 hover:bg-slate-900 border-slate-850 hover:border-cyan-500/30"
                                  : "bg-slate-50 hover:bg-slate-100/80 border-slate-100/80 hover:border-cyan-500/20"
                              }`}
                            >
                              <Globe className="w-4 h-4 text-amber-500 mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                              <div>
                                <h5 className={`text-xs font-bold transition-colors ${isDark ? "text-white group-hover:text-cyan-400" : "text-slate-800 group-hover:text-sky-600"}`}>{res.title}</h5>
                                <p className={`text-[10px] line-clamp-1 mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>{res.subtitle}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Compliance Notices segment */}
                    {searchResults.filter(r => r.type === "notice").length > 0 && (
                      <div className="space-y-2">
                        <h4 className={`text-[10px] font-mono uppercase tracking-widest font-bold px-1 ${isDark ? "text-emerald-400" : "text-emerald-600"}`}>Regulations & Notices</h4>
                        <div className="grid grid-cols-1 gap-1.5">
                          {searchResults.filter(r => r.type === "notice").map((res, i) => (
                            <button
                              key={i}
                              onClick={res.action}
                              className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start gap-3 group ${
                                isDark
                                  ? "bg-slate-900/30 hover:bg-slate-900 border-slate-850 hover:border-emerald-500/30"
                                  : "bg-slate-50 hover:bg-slate-100/80 border-slate-100/80 hover:border-emerald-500/20"
                              }`}
                            >
                              <FileCheck className="w-4 h-4 text-emerald-550 dark:text-emerald-400 mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                              <div>
                                <h5 className={`text-xs font-bold transition-colors ${isDark ? "text-white group-hover:text-emerald-400" : "text-slate-800 group-hover:text-emerald-600"}`}>{res.title}</h5>
                                <p className={`text-[10px] line-clamp-1 mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>{res.subtitle}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Executive Officers segment */}
                    {searchResults.filter(r => r.type === "team").length > 0 && (
                      <div className="space-y-2">
                        <h4 className={`text-[10px] font-mono uppercase tracking-widest font-bold px-1 ${isDark ? "text-purple-400" : "text-purple-600"}`}>Executive Officers</h4>
                        <div className="grid grid-cols-1 gap-1.5">
                          {searchResults.filter(r => r.type === "team").map((res, i) => (
                            <button
                              key={i}
                              onClick={res.action}
                              className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start gap-3 group ${
                                isDark
                                  ? "bg-slate-900/30 hover:bg-slate-900 border-slate-850 hover:border-purple-500/30"
                                  : "bg-slate-50 hover:bg-slate-100/80 border-slate-100/80 hover:border-purple-500/20"
                              }`}
                            >
                              <UserCheck className="w-4 h-4 text-purple-550 dark:text-purple-400 mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                              <div>
                                <h5 className={`text-xs font-bold transition-colors ${isDark ? "text-white group-hover:text-purple-400" : "text-slate-800 group-hover:text-purple-600"}`}>{res.title}</h5>
                                <p className={`text-[10px] line-clamp-1 mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>{res.subtitle}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Corporate Branches segment */}
                    {searchResults.filter(r => r.type === "branch").length > 0 && (
                      <div className="space-y-2">
                        <h4 className={`text-[10px] font-mono uppercase tracking-widest font-bold px-1 ${isDark ? "text-sky-400" : "text-sky-600"}`}>Regional Offices & Contacts</h4>
                        <div className="grid grid-cols-1 gap-1.5">
                          {searchResults.filter(r => r.type === "branch").map((res, i) => (
                            <button
                              key={i}
                              onClick={res.action}
                              className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start gap-3 group ${
                                isDark
                                  ? "bg-slate-900/30 hover:bg-slate-900 border-slate-850 hover:border-sky-500/30"
                                  : "bg-slate-50 hover:bg-slate-100/80 border-slate-100/80 hover:border-sky-500/20"
                              }`}
                            >
                              <MapPin className="w-4 h-4 text-sky-550 dark:text-sky-400 mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                              <div>
                                <h5 className={`text-xs font-bold transition-colors ${isDark ? "text-white group-hover:text-sky-400" : "text-slate-800 group-hover:text-sky-600"}`}>{res.title}</h5>
                                <p className={`text-[10px] line-clamp-1 mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>{res.subtitle}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Sourcing Capabilities/Services segment */}
                    {searchResults.filter(r => r.type === "service").length > 0 && (
                      <div className="space-y-2">
                        <h4 className={`text-[10px] font-mono uppercase tracking-widest font-bold px-1 ${isDark ? "text-[#e31e24]" : "text-[#e31e24]"}`}>Mobilization Services</h4>
                        <div className="grid grid-cols-1 gap-1.5">
                          {searchResults.filter(r => r.type === "service").map((res, i) => (
                            <button
                              key={i}
                              onClick={res.action}
                              className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start gap-3 group ${
                                isDark
                                  ? "bg-slate-900/30 hover:bg-slate-900 border-slate-850 hover:border-[#e31e24]/30"
                                  : "bg-slate-50 hover:bg-slate-100/80 border-slate-100/80 hover:border-[#e31e24]/20"
                              }`}
                            >
                              <Award className="w-4 h-4 text-[#e31e24] mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                              <div>
                                <h5 className={`text-xs font-bold transition-colors ${isDark ? "text-white group-hover:text-[#e31e24]" : "text-slate-800 group-hover:text-[#e31e24]"}`}>{res.title}</h5>
                                <p className={`text-[10px] line-clamp-1 mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>{res.subtitle}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Gallery segment */}
                    {searchResults.filter(r => r.type === "gallery").length > 0 && (
                      <div className="space-y-2">
                        <h4 className={`text-[10px] font-mono uppercase tracking-widest font-bold px-1 ${isDark ? "text-amber-400" : "text-amber-600"}`}>Media & Accomplishments</h4>
                        <div className="grid grid-cols-1 gap-1.5">
                          {searchResults.filter(r => r.type === "gallery").map((res, i) => (
                            <button
                              key={i}
                              onClick={res.action}
                              className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start gap-3 group ${
                                isDark
                                  ? "bg-slate-900/30 hover:bg-slate-900 border-slate-850 hover:border-amber-500/30"
                                  : "bg-slate-50 hover:bg-slate-100/80 border-slate-100/80 hover:border-amber-500/20"
                              }`}
                            >
                              <Image className="w-4 h-4 text-amber-550 dark:text-amber-400 mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                              <div>
                                <h5 className={`text-xs font-bold transition-colors ${isDark ? "text-white group-hover:text-amber-400" : "text-slate-800 group-hover:text-amber-600"}`}>{res.title}</h5>
                                <p className={`text-[10px] line-clamp-1 mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>{res.subtitle}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Credentials & Meta segment */}
                    {searchResults.filter(r => r.type === "meta").length > 0 && (
                      <div className="space-y-2">
                        <h4 className={`text-[10px] font-mono uppercase tracking-widest font-bold px-1 ${isDark ? "text-indigo-400" : "text-indigo-600"}`}>Compliance & Credentials</h4>
                        <div className="grid grid-cols-1 gap-1.5">
                          {searchResults.filter(r => r.type === "meta").map((res, i) => (
                            <button
                              key={i}
                              onClick={res.action}
                              className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start gap-3 group ${
                                isDark
                                  ? "bg-slate-900/30 hover:bg-slate-900 border-slate-850 hover:border-indigo-500/30"
                                  : "bg-slate-50 hover:bg-slate-100/80 border-slate-100/80 hover:border-indigo-500/20"
                              }`}
                            >
                              <Landmark className="w-4 h-4 text-indigo-550 dark:text-indigo-400 mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                              <div>
                                <h5 className={`text-xs font-bold transition-colors ${isDark ? "text-white group-hover:text-indigo-400" : "text-slate-800 group-hover:text-indigo-600"}`}>{res.title}</h5>
                                <p className={`text-[10px] line-clamp-1 mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>{res.subtitle}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom footer guidelines */}
              <div className={`text-center pt-2 border-t ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                <span className={`text-[9px] font-mono ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                  Asia Link Search Engine • Real-time Compliance Indexing • ESC to cancel
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
export {};
