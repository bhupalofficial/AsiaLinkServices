import React, { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { 
  Lock, KeyRound, Save, Plus, Trash2, Edit, Check, AlertCircle, 
  Upload, FileText, Globe, Users, FileCheck, ArrowLeft, Settings, Info, Clock, CheckCircle2, Database,
  Mail, LogOut, Eye, EyeOff, Search, Calendar, ChevronLeft, ChevronRight, X, RefreshCw,
  Image, Inbox, GripVertical, Menu, CornerDownRight, Reply, Send,
  FileSpreadsheet, Printer, Download, LayoutDashboard, Activity,
  Sun, Moon, Bell, Phone, Sparkles, Briefcase, Sliders, ShieldCheck, Heart,
  ArrowUp, ArrowDown, MapPin, User, Smartphone,
  Handshake, ShieldAlert, Scale, ClipboardList, GitMerge, BarChart3
} from "lucide-react";
import * as XLSX from "xlsx";
import { CMSData, Vacancy, Notice, TeamMember, ClientLogo, GalleryItem, RecruitedCategoryGroup, Branch } from "../types";

const monthsList = [
  { value: "01", label: "Jan" },
  { value: "02", label: "Feb" },
  { value: "03", label: "Mar" },
  { value: "04", label: "Apr" },
  { value: "05", label: "May" },
  { value: "06", label: "Jun" },
  { value: "07", label: "Jul" },
  { value: "08", label: "Aug" },
  { value: "09", label: "Sep" },
  { value: "10", label: "Oct" },
  { value: "11", label: "Nov" },
  { value: "12", label: "Dec" }
];

const currentYear = new Date().getFullYear();
const yearsList = Array.from({ length: 90 }, (_, i) => String(currentYear - i));
const daysList = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0"));

const cleanMapEmbedUrl = (val: string): string => {
  if (!val) return "";
  const trimmed = val.trim();
  
  // 1. If it's an iframe tag, extract the src attribute (supports single/double quotes)
  const iframeRegex = /<iframe[^>]+src=["']([^"']+)["']/i;
  const match = trimmed.match(iframeRegex);
  let url = match && match[1] ? match[1] : trimmed;

  // 2. If it's already an embeddable format, return it
  if (url.includes("/maps/embed") || url.includes("output=embed")) {
    return url;
  }

  // 3. Convert standard Google Maps place and coordinate links to embeddable q-parameter format
  // Matches internal 3d/4d parameters: !3d27.732917!4d85.355057
  const d3d4Match = url.match(/!3d([0-9.-]+).*!4d([0-9.-]+)/);
  if (d3d4Match && d3d4Match[1] && d3d4Match[2]) {
    const lat = parseFloat(d3d4Match[1]);
    const lng = parseFloat(d3d4Match[2]);
    if (!isNaN(lat) && !isNaN(lng)) {
      return `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
    }
  }

  // Matches camera viewport coordinate format: @27.7329182,85.3544133
  const atMatch = url.match(/@([0-9.-]+),([0-9.-]+)/);
  if (atMatch && atMatch[1] && atMatch[2]) {
    const lat = parseFloat(atMatch[1]);
    const lng = parseFloat(atMatch[2]);
    if (!isNaN(lat) && !isNaN(lng)) {
      return `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
    }
  }

  // If it is a generic place query link e.g. /maps/place/Some+Location
  if (url.includes("/maps/place/")) {
    const placeMatch = url.match(/place\/([^/?#\s]+)/);
    if (placeMatch && placeMatch[1]) {
      const query = decodeURIComponent(placeMatch[1]).replace(/\+/g, " ");
      return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`;
    }
  }

  return url;
};

interface AdminPanelProps {
  cmsData: CMSData;
  onSaveCMS: (updatedData: CMSData) => Promise<void>;
  onExit: () => void;
  isDark: boolean;
  theme: any;
  onToggleTheme?: () => void;
}

export default function AdminPanel({ cmsData, onSaveCMS, onExit, isDark, theme, onToggleTheme }: AdminPanelProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isVerifyingSession, setIsVerifyingSession] = useState(true);
  const [lockoutRemaining, setLockoutRemaining] = useState<number | null>(null);
  const [buttonSuccess, setButtonSuccess] = useState<{ [key: string]: boolean }>({});

  // Forgot password flow states
  const [isForgotPasswordMode, setIsForgotPasswordMode] = useState(false);
  const [forgotPasswordAvailable, setForgotPasswordAvailable] = useState(true);
  const [forgotPasswordStep, setForgotPasswordStep] = useState<"questions" | "otp">("questions");
  const [recoveryQuestions, setRecoveryQuestions] = useState<string[]>([]);
  const [recoveryAnswers, setRecoveryAnswers] = useState<string[]>(["", "", ""]);
  const [recoveryOtp, setRecoveryOtp] = useState("");
  const [newRecoveryPassword, setNewRecoveryPassword] = useState("");
  const [confirmRecoveryPassword, setConfirmRecoveryPassword] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [recoverySuccess, setRecoverySuccess] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [simulatedOtpCode, setSimulatedOtpCode] = useState("");

  const triggerButtonSuccess = (key: string) => {
    setButtonSuccess(prev => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setButtonSuccess(prev => ({ ...prev, [key]: false }));
    }, 2500);
  };
  const [activeTab, setActiveTab] = useState<"overview" | "demands" | "notices" | "partners" | "team" | "pdf" | "root-settings" | "company-details" | "messages" | "gallery" | "specializations" | "site-setup" | "subscribers" >(() => {
    const savedTab = sessionStorage.getItem("asialink_admin_active_tab");
    const allowedTabs = ["overview", "demands", "notices", "partners", "team", "pdf", "root-settings", "company-details", "messages", "gallery", "specializations", "site-setup", "subscribers"];
    if (savedTab && allowedTabs.includes(savedTab)) {
      return savedTab as any;
    }
    return "overview";
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem("asialink_admin_sidebar_collapsed") === "true";
  });

  const toggleSidebar = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      localStorage.setItem("asialink_admin_sidebar_collapsed", String(next));
      return next;
    });
  };

  // Sync activeTab to sessionStorage
  useEffect(() => {
    sessionStorage.setItem("asialink_admin_active_tab", activeTab);
  }, [activeTab]);

  // Admin Activity Log persistence
  const [activityLogs, setActivityLogs] = useState<{ id: string; action: string; category: string; timestamp: string }[]>(() => {
    const saved = localStorage.getItem("asialink_admin_activity_logs");
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const activeLogs = parsed.filter(log => {
            try {
              return new Date(log.timestamp).getTime() >= thirtyDaysAgo;
            } catch (err) {
              return true;
            }
          });
          if (activeLogs.length !== parsed.length) {
            localStorage.setItem("asialink_admin_activity_logs", JSON.stringify(activeLogs));
          }
          return activeLogs;
        }
      } catch (e) {}
    }
    return [
      { id: "1", action: "Successfully authenticated master administrator credentials", category: "auth", timestamp: new Date(Date.now() - 3 * 60000).toISOString() },
      { id: "2", action: "Synchronized active recruitment vacancies with JSON database", category: "database", timestamp: new Date(Date.now() - 45 * 60000).toISOString() },
      { id: "3", action: "Conducted security audit of external SMTP connection", category: "settings", timestamp: new Date(Date.now() - 120 * 60000).toISOString() },
      { id: "4", action: "Re-ordered affiliate partner logos layout on homepage", category: "layout", timestamp: new Date(Date.now() - 180 * 60000).toISOString() },
      { id: "5", action: "Verified client CVs and passports integrity", category: "database", timestamp: new Date(Date.now() - 240 * 60000).toISOString() }
    ].filter(log => new Date(log.timestamp).getTime() >= thirtyDaysAgo);
  });

  const logActivity = (action: string, category: string) => {
    const newLog = {
      id: Date.now().toString(),
      action,
      category,
      timestamp: new Date().toISOString()
    };
    setActivityLogs(prev => {
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const activeLogs = prev.filter(log => {
        try {
          return new Date(log.timestamp).getTime() >= thirtyDaysAgo;
        } catch (err) {
          return true;
        }
      });
      const updated = [newLog, ...activeLogs].slice(0, 50); // Keep last 50
      localStorage.setItem("asialink_admin_activity_logs", JSON.stringify(updated));
      return updated;
    });
  };

  const formatRelativeTime = (isoString: string) => {
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d ago`;
    } catch (e) {
      return "Recent";
    }
  };

  // Root Settings states
  const [rootEmail, setRootEmail] = useState("");
  const [loadedRootEmail, setLoadedRootEmail] = useState("");
  const [promptInputPassword, setPromptInputPassword] = useState("");
  const [promptError, setPromptError] = useState("");
  const [passwordPrompt, setPasswordPrompt] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: (password: string) => void;
    onCancel: () => void;
  }>({
    isOpen: false,
    title: "",
    description: "",
    onConfirm: () => {},
    onCancel: () => {}
  });
   const [rootPassword, setRootPassword] = useState("");
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [smtpHost, setSmtpHost] = useState("smtp.gmail.com");
  const [smtpPort, setSmtpPort] = useState("465");
  const [smtpSecure, setSmtpSecure] = useState(true);
  const [showRootPassword, setShowRootPassword] = useState(false);
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [isFetchingConfig, setIsFetchingConfig] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [isTogglingMaintenance, setIsTogglingMaintenance] = useState(false);
  const [securityQuestions, setSecurityQuestions] = useState<Array<{ question: string; answer: string }>>([
    { question: "What was the name of your first pet?", answer: "" },
    { question: "What is your mother's maiden name?", answer: "" },
    { question: "In which city were you born?", answer: "" }
  ]);

  // Firebase states (Removed)

  // Maintenance & Persistence System states
  const [isDownloadingBackup, setIsDownloadingBackup] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState<"idle" | "restoring" | "success" | "error">("idle");
  const [restoreErrorMsg, setRestoreErrorMsg] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const [resetStatus, setResetStatus] = useState<"idle" | "resetting" | "success" | "error">("idle");
  const [resetErrorMsg, setResetErrorMsg] = useState("");
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetInputPhrase, setResetInputPhrase] = useState("");

  // SMTP Celebration Diagnostics & Manual Send hooks
  const [smtpDiagnosticStatus, setSmtpDiagnosticStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [smtpDiagnosticMessage, setSmtpDiagnosticMessage] = useState("");
  const [isClearingEmailLogs, setIsClearingEmailLogs] = useState(false);

  // Company Settings states
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyAltPhone, setCompanyAltPhone] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [companyAltEmail, setCompanyAltEmail] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [companyPostalBox, setCompanyPostalBox] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [companyFacebook, setCompanyFacebook] = useState("");
  const [companyWhatsapp, setCompanyWhatsapp] = useState("");
  const [companyGoogleMapLink, setCompanyGoogleMapLink] = useState("");
  const [companyGoogleMapEmbed, setCompanyGoogleMapEmbed] = useState("");
  const [heroBgUrl, setHeroBgUrl] = useState("");
  const [isHeroDragActive, setIsHeroDragActive] = useState(false);
  const [companyLogoUrl, setCompanyLogoUrl] = useState("");
  const [isLogoDragActive, setIsLogoDragActive] = useState(false);
  const [isSavingCompany, setIsSavingCompany] = useState(false);
  const [isSavedTeamPhoto, setIsSavedTeamPhoto] = useState(false);
  const [companyEstablishedDate, setCompanyEstablishedDate] = useState(""); // added, not revealed in public
  const [isCompanyDetailsDirty, setIsCompanyDetailsDirty] = useState(false);

  const getEstYear = () => {
    if (!companyEstablishedDate) return 1998;
    const parsed = new Date(companyEstablishedDate).getFullYear();
    if (parsed && !isNaN(parsed)) return parsed;
    const match = companyEstablishedDate.match(/\b(19\d\d|20\d\d)\b/);
    if (match) return parseInt(match[0]);
    const num = parseInt(companyEstablishedDate);
    if (num && num >= 1900 && num <= 2100) return num;
    return 1998;
  };

  // Privacy Policy & Terms & Conditions States
  const [privacyDocId, setPrivacyDocId] = useState("");
  const [privacyEffectiveDate, setPrivacyEffectiveDate] = useState("");
  const [privacyText, setPrivacyText] = useState("");

  const [termsDocId, setTermsDocId] = useState("");
  const [termsEffectiveDate, setTermsEffectiveDate] = useState("");
  const [termsText, setTermsText] = useState("");
  const [isSavedChairman, setIsSavedChairman] = useState(false);
  const [legalEditorTab, setLegalEditorTab] = useState<"privacy" | "terms">("privacy");

  const [selectedSiteSetupSection, setSelectedSiteSetupSection] = useState<
    "affiliates" | "specializations" | "benchmark" | "procedures" | "partner-us" | "privacy-policy" | "terms-conditions" | "csr" | "introduction" | "mission-vision" | "services-workflow" | "office-hours" | "branches" | "mobile-apps"
  >("affiliates");
  const [isSetupDropdownOpen, setIsSetupDropdownOpen] = useState(false);

  // Site Setup Admin Password Verification Modal States
  const [pendingSiteSetupSave, setPendingSiteSetupSave] = useState<{
    type: "section" | "specialization";
    section?: "benchmark" | "procedures" | "partner-us" | "privacy-policy" | "terms-conditions" | "csr" | "introduction" | "mission-vision" | "services-workflow" | "office-hours" | "branches" | "mobile-apps";
  } | null>(null);
  const [siteSetupPassword, setSiteSetupPassword] = useState("");
  const [isVerifyingSiteSetupPassword, setIsVerifyingSiteSetupPassword] = useState(false);
  const [siteSetupPasswordError, setSiteSetupPasswordError] = useState("");
  const [showSiteSetupPassword, setShowSiteSetupPassword] = useState(false);

  // Site Setup Deletion Password Verification States
  const [deletePassword, setDeletePassword] = useState("");
  const [deletePasswordError, setDeletePasswordError] = useState("");
  const [isVerifyingDeletePassword, setIsVerifyingDeletePassword] = useState(false);
  const [showDeletePassword, setShowDeletePassword] = useState(false);

  const triggerSiteSetupSave = async (
    type: "section" | "specialization",
    sectionName?: "benchmark" | "procedures" | "partner-us" | "privacy-policy" | "terms-conditions" | "csr" | "introduction" | "mission-vision" | "services-workflow" | "office-hours" | "branches" | "mobile-apps"
  ) => {
    // Exception: Branches and affiliates do not require a password
    const requiresPassword = !(type === "section" && (sectionName === "branches" || sectionName === "branches" as any));

    if (requiresPassword) {
      // Prompt for password
      setPendingSiteSetupSave({ type, section: sectionName });
      setSiteSetupPassword("");
      setSiteSetupPasswordError("");
      setShowSiteSetupPassword(false);
    } else {
      // No password required, save directly
      setIsSaving(true);
      try {
        if (type === "section" && sectionName) {
          await handleSaveSiteSetupSection(sectionName as any);
        } else if ((type as any) === "specialization") {
          await saveSpecialization();
        }
      } catch (err: any) {
        notifyError(`Failed to save: ${err.message}`);
      } finally {
        setIsSaving(false);
      }
    }
  };

  // Site Setup: Benchmark section states
  const [benchmarkTitle, setBenchmarkTitle] = useState("");
  const [benchmarkDesc, setBenchmarkDesc] = useState("");
  const [benchmarkStats, setBenchmarkStats] = useState<{ val: string; label: string; desc: string; highlightColor: string }[]>([]);

  // Site Setup: Sourcing procedures
  const [proceduresTitle, setProceduresTitle] = useState("");
  const [proceduresDesc, setProceduresDesc] = useState("");
  const [selectionStepsList, setSelectionStepsList] = useState<{ id: string; title: string; description: string; order: number }[]>([]);

  // Site Setup: Sourcing procedures helper methods
  const moveSelectionStepUp = (index: number) => {
    if (index === 0) return;
    const updated = [...selectionStepsList];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    setSelectionStepsList(updated);
  };

  const moveSelectionStepDown = (index: number) => {
    if (index === selectionStepsList.length - 1) return;
    const updated = [...selectionStepsList];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    setSelectionStepsList(updated);
  };

  const addSelectionStep = () => {
    const nextOrder = selectionStepsList.length + 1;
    setSelectionStepsList(prev => [
      ...prev,
      {
        id: `sel-custom-${Date.now()}`,
        title: "New Procedure Step",
        description: "Describe the sourcing, orientation, or testing procedure guidelines here.",
        order: nextOrder
      }
    ]);
  };

  const deleteSelectionStep = (index: number) => {
    setSelectionStepsList(prev => prev.filter((_, i) => i !== index));
  };

  // Site Setup: Benchmark helper methods
  const moveBenchmarkStatUp = (index: number) => {
    if (index === 0) return;
    const updated = [...benchmarkStats];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    setBenchmarkStats(updated);
  };

  const moveBenchmarkStatDown = (index: number) => {
    if (index === benchmarkStats.length - 1) return;
    const updated = [...benchmarkStats];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    setBenchmarkStats(updated);
  };

  const addBenchmarkStat = () => {
    setBenchmarkStats(prev => [
      ...prev,
      {
        val: "10+",
        label: "New Metric",
        desc: "Metric description context",
        highlightColor: "text-sky-500 font-extrabold"
      }
    ]);
  };

  const deleteBenchmarkStat = (index: number) => {
    setBenchmarkStats(prev => prev.filter((_, i) => i !== index));
  };

  // Site Setup: Why partner helper methods
  const movePartnerUsCardUp = (index: number) => {
    if (index === 0) return;
    const updated = [...partnerUsCards];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    setPartnerUsCards(updated);
  };

  const movePartnerUsCardDown = (index: number) => {
    if (index === partnerUsCards.length - 1) return;
    const updated = [...partnerUsCards];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    setPartnerUsCards(updated);
  };

  const addPartnerUsCard = () => {
    setPartnerUsCards(prev => [
      ...prev,
      {
        title: "New Selling Proposition",
        description: "Outline an authentic benefit, license verification, or operational standard here.",
        iconName: "Award",
        colorType: "blue"
      }
    ]);
  };

  const deletePartnerUsCard = (index: number) => {
    setPartnerUsCards(prev => prev.filter((_, i) => i !== index));
  };

  // Site Setup: Why partner
  const [partnerUsTitle, setPartnerUsTitle] = useState("");
  const [partnerUsDesc, setPartnerUsDesc] = useState("");
  const [partnerUsCards, setPartnerUsCards] = useState<{ title: string; description: string; iconName: string; colorType: "blue" | "red" }[]>([]);

  // Site Setup: CSR
  const [csrTitle, setCsrTitle] = useState("");
  const [csrSubtitle, setCsrSubtitle] = useState("");
  const [csrSections, setCsrSections] = useState<{ title: string; content: string }[]>([]);
  const [csrText, setCsrText] = useState("");

  // Site Setup: Introduction
  const [introDesc, setIntroDesc] = useState("");
  const [introHeadline, setIntroHeadline] = useState("");
  const [introParagraphs, setIntroParagraphs] = useState<string[]>([]);
  const [trustQuoteState, setTrustQuoteState] = useState("");

  // Site Setup: Mission & Vision
  const [missionTitleState, setMissionTitleState] = useState("");
  const [missionTextState, setMissionTextState] = useState("");
  const [visionTitleState, setVisionTitleState] = useState("");
  const [visionTextState, setVisionTextState] = useState("");

  // Site Setup: Office Hours
  const [officeDaysState, setOfficeDaysState] = useState("");
  const [officeHoursState, setOfficeHoursState] = useState("");

  // Site Setup: Mobile Apps
  const [mobileAppsState, setMobileAppsState] = useState<{
    android: { type: "file" | "link" | "none"; fileUrl?: string; fileName?: string; linkUrl?: string };
    ios: { type: "file" | "link" | "none"; fileUrl?: string; fileName?: string; linkUrl?: string };
  }>({
    android: { type: "none" },
    ios: { type: "none" }
  });

  // Site Setup: Services section
  const [servicesList, setServicesList] = useState<{ id: string; iconName: string; slug: string; title: string; description: string; points: string[]; color: string; lightColor: string }[]>([]);
  const [workflowStepsList, setWorkflowStepsList] = useState<{ step: string; title: string; description: string; iconName: string }[]>([]);

  // Site Setup: Services & Workflow helpers
  const moveServiceUp = (index: number) => {
    if (index === 0) return;
    const updated = [...servicesList];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    setServicesList(updated);
  };

  const moveServiceDown = (index: number) => {
    if (index === servicesList.length - 1) return;
    const updated = [...servicesList];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    setServicesList(updated);
  };

  const addService = () => {
    setServicesList(prev => [
      ...prev,
      {
        id: `srv_${Date.now()}`,
        iconName: "Globe",
        slug: "New Service",
        title: "Dynamic Service Title",
        description: "Short description of the new service.",
        points: ["Key service feature", "Compliant processes"],
        color: "from-blue-500/20 to-cyan-500/20 text-cyan-500",
        lightColor: "bg-cyan-50 text-[#0073aa] border-cyan-100"
      }
    ]);
  };

  const deleteService = (index: number) => {
    setServicesList(prev => prev.filter((_, i) => i !== index));
  };

  const moveWorkflowStepUp = (index: number) => {
    if (index === 0) return;
    const updated = [...workflowStepsList];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    const reindexed = updated.map((item, idx) => ({
      ...item,
      step: String(idx + 1).padStart(2, "0")
    }));
    setWorkflowStepsList(reindexed);
  };

  const moveWorkflowStepDown = (index: number) => {
    if (index === workflowStepsList.length - 1) return;
    const updated = [...workflowStepsList];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    const reindexed = updated.map((item, idx) => ({
      ...item,
      step: String(idx + 1).padStart(2, "0")
    }));
    setWorkflowStepsList(reindexed);
  };

  const addWorkflowStep = () => {
    const nextStepNum = String(workflowStepsList.length + 1).padStart(2, "0");
    setWorkflowStepsList(prev => [
      ...prev,
      {
        step: nextStepNum,
        title: "New Deployment Step",
        description: "Description of the deployment/compliance workflow step.",
        iconName: "Compass"
      }
    ]);
  };

  const deleteWorkflowStep = (index: number) => {
    setWorkflowStepsList(prev => {
      const remaining = prev.filter((_, i) => i !== index);
      return remaining.map((item, idx) => ({
        ...item,
        step: String(idx + 1).padStart(2, "0")
      }));
    });
  };

  // Reply states for contact inquiries
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [isSendingReply, setIsSendingReply] = useState(false);

  // JSON Database Collections States
  const [applications, setApplications] = useState<any[]>([]);
  const [isLoadingApps, setIsLoadingApps] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messageSubTab, setMessageSubTab] = useState<"active" | "resolved">("active");
  const [messagePage, setMessagePage] = useState(1);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [isLoadingSubscribers, setIsLoadingSubscribers] = useState(false);
  const [subscriberSearch, setSubscriberSearch] = useState("");
  const [subscriberPage, setSubscriberPage] = useState(1);
  const subscribersPerPage = 20;

  // Custom non-blocking modal states for iframe compatibility
  const [subscriberToBan, setSubscriberToBan] = useState<string | null>(null);
  const [banReasonText, setBanReasonText] = useState("");
  const [subscriberToDelete, setSubscriberToDelete] = useState<string | null>(null);

  useEffect(() => {
    setSubscriberPage(1);
  }, [subscriberSearch]);

  // Excel Spreadsheet states
  const [activeCell, setActiveCell] = useState<{ row: number; col: string } | null>(null);
  const [cellFocusValue, setCellFocusValue] = useState<string>("");
  const [selectedCandidateForModal, setSelectedCandidateForModal] = useState<any | null>(null);
  const [selectedInquiryForModal, setSelectedInquiryForModal] = useState<any | null>(null);
  const [selectedInquiryDetail, setSelectedInquiryDetail] = useState<any | null>(null);
  const [expandedInquiryIds, setExpandedInquiryIds] = useState<Record<string, boolean>>({});

  // Load applications from our JSON database
  const loadApplications = async () => {
    setIsLoadingApps(true);
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch("/api/admin/applications", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setApplications(data.applications || []);
      } else {
        notifyError(data.error || "Failed to load job applications.");
      }
    } catch (err: any) {
      notifyError(`Failed to fetch applications: ${err.message}`);
    } finally {
      setIsLoadingApps(false);
    }
  };

  // Load contact inquiries from our JSON database
  const loadMessages = async () => {
    setIsLoadingMessages(true);
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch("/api/admin/messages", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessages(data.messages || []);
      } else {
        notifyError(data.error || "Failed to load contact inquiries.");
      }
    } catch (err: any) {
      notifyError(`Failed to fetch contact inquiries: ${err.message}`);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // Load email subscribers from our JSON database
  const loadSubscribers = async () => {
    setIsLoadingSubscribers(true);
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch("/api/admin/subscribers", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSubscribers(data.subscribers || []);
      } else {
        notifyError(data.error || "Failed to load subscribers.");
      }
    } catch (err: any) {
      notifyError(`Failed to fetch subscribers: ${err.message}`);
    } finally {
      setIsLoadingSubscribers(false);
    }
  };

  const handleBanSubscriber = (id: string) => {
    setSubscriberToBan(id);
    setBanReasonText("");
  };

  const submitBanSubscriber = async () => {
    if (!subscriberToBan) return;
    const id = subscriberToBan;
    const reason = banReasonText.trim();
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch(`/api/admin/subscribers/${id}/ban`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ banReason: reason })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        notifySuccess("Subscriber banned successfully. Notification email dispatched.");
        setSubscriberToBan(null);
        setBanReasonText("");
        loadSubscribers();
        logActivity(`Banned subscriber (ID: ${id})`, "database");
      } else {
        notifyError(data.error || "Failed to ban subscriber.");
      }
    } catch (err: any) {
      notifyError(`Failed to ban subscriber: ${err.message}`);
    }
  };

  const handleUnbanSubscriber = async (id: string) => {
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch(`/api/admin/subscribers/${id}/unban`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        notifySuccess("Subscriber unbanned successfully.");
        loadSubscribers();
        logActivity(`Unbanned subscriber (ID: ${id})`, "database");
      } else {
        notifyError(data.error || "Failed to unban subscriber.");
      }
    } catch (err: any) {
      notifyError(`Failed to unban subscriber: ${err.message}`);
    }
  };

  const handleDeleteSubscriber = (id: string) => {
    setSubscriberToDelete(id);
  };

  const submitDeleteSubscriber = async () => {
    if (!subscriberToDelete) return;
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const id = subscriberToDelete;
      const res = await fetch(`/api/admin/subscribers/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        notifySuccess("Subscriber permanently deleted. Notification email dispatched.");
        setSubscriberToDelete(null);
        loadSubscribers();
        logActivity(`Deleted subscriber (ID: ${id})`, "database");
      } else {
        notifyError(data.error || "Failed to delete subscriber.");
      }
    } catch (err: any) {
      notifyError(`Failed to delete subscriber: ${err.message}`);
    }
  };

  // Delete a job application profile permanently (called after custom modal confirmation)
  const deleteApplication = async (id: string) => {
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch(`/api/admin/applications/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        notifySuccess("Job application deleted from database.");
        logActivity(`Deleted candidate job application (ID: ${id})`, "database");
        setApplications(prev => prev.filter(a => a.id !== id));
      } else {
        notifyError(data.error || "Failed to delete application.");
      }
    } catch (err: any) {
      notifyError(`Deletion error: ${err.message}`);
    }
  };

  // Delete a contact message log permanently (called after custom modal confirmation)
  const deleteMessage = async (id: string) => {
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch(`/api/admin/messages/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        notifySuccess("Contact inquiry erased from database.");
        logActivity(`Erased contact form inquiry log (ID: ${id})`, "inquiry");
        setMessages(prev => prev.filter(m => m.id !== id));
        if (selectedInquiryDetail?.id === id) {
          setSelectedInquiryDetail(null);
        }
      } else {
        notifyError(data.error || "Failed to delete message.");
      }
    } catch (err: any) {
      notifyError(`Deletion error: ${err.message}`);
    }
  };

  // Reply to contact message via server API
  const handleSendReply = async (id: string) => {
    if (!replyContent.trim()) {
      notifyError("Reply message content cannot be empty.");
      return;
    }
    setIsSendingReply(true);
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch(`/api/admin/messages/${id}/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ replyMessage: replyContent })
        
      });
      const data = await res.json();
      if (res.ok && data.success) {
        notifySuccess(data.message || "Reply email successfully dispatched via SMTP.");
        logActivity(`Replied to contact inquiry ID: ${id} and resolved support ticket`, "inquiry");
        await loadMessages();
        triggerButtonSuccess("reply-" + id);
        setTimeout(() => {
          setActiveReplyId(null);
          setReplyContent("");
        }, 1500);
      } else {
        notifyError(data.error || "Failed to deliver message reply.");
      }
    } catch (err: any) {
      notifyError(`Error delivering reply: ${err.message}`);
    } finally {
      setIsSendingReply(false);
    }
  };

  // Quiet sync helpers to update applications and messages in the background without layout/loader flashing
  const syncApplicationsQuietly = async () => {
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      if (!token) return;
      const res = await fetch("/api/admin/applications", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.applications) {
          setApplications(data.applications);
        }
      }
    } catch (err) {
      console.warn("Background application sync failed:", err);
    }
  };

  const syncMessagesQuietly = async () => {
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      if (!token) return;
      const res = await fetch("/api/admin/messages", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.messages) {
          setMessages(data.messages);
        }
      }
    } catch (err) {
      console.warn("Background messages sync failed:", err);
    }
  };

  // Automatically fetch database lists when their respective tabs are activated and set up background sync
  useEffect(() => {
    if (isAuthenticated) {
      if (activeTab === "demands" || activeTab === "overview") {
        loadApplications();
      }
      if (activeTab === "messages" || activeTab === "overview") {
        loadMessages();
      }
      if (activeTab === "overview" || activeTab === "subscribers") {
        loadSubscribers();
      }

      // Establish real-time background sync interval (every 20 seconds)
      const syncInterval = setInterval(() => {
        if (activeTab === "demands" || activeTab === "overview") {
          syncApplicationsQuietly();
        }
        if (activeTab === "messages" || activeTab === "overview") {
          syncMessagesQuietly();
        }
        if (activeTab === "overview" || activeTab === "subscribers") {
          loadSubscribers();
        }
      }, 20000);

      return () => clearInterval(syncInterval);
    }
  }, [activeTab, isAuthenticated]);

  // Sync CMS contactInfo into states
  useEffect(() => {
    if (cmsData?.contactInfo) {
      setCompanyPhone(cmsData.contactInfo.phone || "");
      setCompanyAltPhone(cmsData.contactInfo.alternatePhone || "");
      setCompanyEmail(cmsData.contactInfo.email || "");
      setCompanyAltEmail(cmsData.contactInfo.alternateEmail || "");
      setCompanyAddress(cmsData.contactInfo.address || "");
      setCompanyPostalBox(cmsData.contactInfo.postalBox || "");
      setCompanyWebsite(cmsData.contactInfo.website || "");
      setCompanyFacebook(cmsData.contactInfo.facebook || "");
      setCompanyWhatsapp(cmsData.contactInfo.whatsapp || "");
      setCompanyGoogleMapLink(cmsData.contactInfo.googleMapLink || "");
      setCompanyGoogleMapEmbed(cmsData.contactInfo.googleMapEmbed || "");
    }
    if (cmsData) {
      setHeroBgUrl(cmsData.heroBgUrl || "");
      setCompanyLogoUrl(cmsData.logoUrl || "");
      setCompanyEstablishedDate(cmsData.establishedDate || "");
    }
    if (cmsData?.privacyPolicy) {
      setPrivacyDocId(cmsData.privacyPolicy.documentId || "");
      setPrivacyEffectiveDate(cmsData.privacyPolicy.effectiveDate || "");
      if (cmsData.privacyPolicy.text) {
        setPrivacyText(cmsData.privacyPolicy.text);
      } else if (cmsData.privacyPolicy.sections && cmsData.privacyPolicy.sections.length > 0) {
        const formatted = cmsData.privacyPolicy.sections.map(s => `${s.title}\n${s.content}`).join("\n\n");
        setPrivacyText(formatted);
      } else {
        setPrivacyText("");
      }
    }
    if (cmsData?.termsConditions) {
      setTermsDocId(cmsData.termsConditions.documentId || "");
      setTermsEffectiveDate(cmsData.termsConditions.effectiveDate || "");
      if (cmsData.termsConditions.text) {
        setTermsText(cmsData.termsConditions.text);
      } else if (cmsData.termsConditions.sections && cmsData.termsConditions.sections.length > 0) {
        const formatted = cmsData.termsConditions.sections.map(s => `${s.title}\n${s.content}`).join("\n\n");
        setTermsText(formatted);
      } else {
        setTermsText("");
      }
    }
    if (cmsData) {
      // Benchmark
      setBenchmarkTitle(cmsData.ethicalBenchmark?.title || "The Benchmark of Ethical Sourced Mobilization");
      setBenchmarkDesc(cmsData.ethicalBenchmark?.description || `Matched vetting solutions since ${cmsData.establishedDate || "1998-08-23"}. Govern and operate under license numbers authorized by Ministry of Labour, Employment and Social Security, Nepal.`);
      setBenchmarkStats(cmsData.ethicalBenchmark?.stats || [
        { val: `${new Date().getFullYear() - (cmsData.establishedDate ? (new Date(cmsData.establishedDate).getFullYear() || 1998) : 1998)}+`, label: "Years of Excellence", desc: `Established in ${cmsData.establishedDate || "1998-08-23"}`, highlightColor: "text-[#e31e24]" },
        { val: "98%", label: "Success Rate", desc: "Visa & Deployment accuracy", highlightColor: "text-emerald-500 font-extrabold" },
        { val: "25k+", label: "Professionals Placed", desc: "Across primary indices", highlightColor: "text-[#0073aa]" },
        { val: "12+", label: "Sovereign Countries", desc: "Global trade routes", highlightColor: "text-[#0073aa]" }
      ]);

      // Sourcing procedures
      setProceduresTitle(cmsData.sourcingProcedures?.title || "Sourcing & Orientation Procedures");
      setProceduresDesc(cmsData.sourcingProcedures?.description || "Our comprehensive 9-step recruitment workflow ensures absolute compliance with Saudi, UAE, Qatar, and Japanese state rules.");
      setSelectionStepsList(cmsData.selectionSteps || []);

      // Why partner with us
      setPartnerUsTitle(cmsData.whyPartner?.title || "Why Partner With Us?");
      setPartnerUsDesc(cmsData.whyPartner?.description || "We provide comprehensive recruitment solutions tailored to your organization's needs");
      const rawCards = cmsData.whyPartner?.cards || [
        { title: "Quality Candidates", description: "Access to a vast pool of pre-screened, qualified candidates ready to meet your workforce requirements.", iconName: "Users", colorType: "blue" },
        { title: "Fast Processing", description: "Streamlined recruitment process ensuring quick turnaround times from application to deployment.", iconName: "Clock", colorType: "red" },
        { title: "Legal Compliance", description: "Full compliance with international labor laws and regulations, ensuring hassle-free recruitment.", iconName: "ShieldCheck", colorType: "blue" },
        { title: "24/7 Support", description: "Dedicated support team available round the clock to address your concerns and requirements.", iconName: "Headphones", colorType: "red" },
        { title: "Global Network", description: "Extensive network across multiple countries enabling seamless international recruitment.", iconName: "Globe", colorType: "blue" },
        { title: "Certified Agency", description: "Licensed and certified by government authorities, ensuring credibility and trustworthiness.", iconName: "Award", colorType: "red" }
      ];
      setPartnerUsCards(
        rawCards.map(c => ({
          title: c.title,
          description: c.description,
          iconName: c.iconName,
          colorType: (c.colorType === "red" ? "red" : "blue") as "blue" | "red"
        }))
      );

      // CSR
      setCsrTitle(cmsData.csrContent?.title || "Corporate Social Responsibility (CSR)");
      setCsrSubtitle(cmsData.csrContent?.subtitle || "Asia Link Services Pvt. Ltd. | Sustainable Development Commitment");
      const defaultCsrSections = [
        { title: "1. Ethical Recruitment & International Compliance", content: "Asia Link Services proudly advocates and strictly implements transparent and compliant recruitment standards. We work diligently with international partners to ensure all candidates are placed with absolute integrity, preserving fair practices and candidate welfare. We maintain complete compatibility with the Responsible Business Alliance (RBA) guidelines." },
        { title: "2. Community Welfare & Safe Remittance Seminars", content: "Our agency invests actively in local Nepalese community welfare. We regularly host free financial literacy, digital banking, and safe remittance seminars in suburban and rural provinces across Nepal. This ensures that workers can handle domestic savings security and protect their earned income." },
        { title: "3. Educational Opportunities & Youth Advocacy", content: "We provide direct support, school materials sponsorship, and professional technical vocational grants for children and dependent family members of deployed Nepalese candidates. This supports sustainable family growth and community levels in rural districts." },
        { title: "4. Environmental Sustainability & Green Headquarters", content: "At our headquarters in Bansbari, Kathmandu, we maintain environment-conscious workflows. Since 2024, our digital transformation strategy has transitioned over 85% of physical files into secure digital assets, significantly cutting local paper consumption. We also maintain energy-efficient systems to limit our carbon footprint." }
      ];
      setCsrSections(cmsData.csrContent?.sections || defaultCsrSections);
      if (cmsData.csrContent?.text) {
        setCsrText(cmsData.csrContent.text);
      } else {
        const activeSections = cmsData.csrContent?.sections || defaultCsrSections;
        const formatted = activeSections.map(s => `${s.title}\n${s.content}`).join("\n\n");
        setCsrText(formatted);
      }

      // Introduction
      setIntroDesc(cmsData.introduction?.description || `Nepal's premier government-recognized manpower recruitment firm, delivering institutional trust and transparency since ${cmsData.establishedDate || "1998-08-23"}.`);
      setIntroHeadline(cmsData.introduction?.headline || "Empowering Global Enterprise with Reliable Nepalese Manpower");
      setIntroParagraphs(cmsData.introduction?.paragraphs || [
        "Asia Link Services Pvt. Ltd. is a premier, government-recognized recruitment firm headquartered in Kathmandu, Nepal. Our comprehensive network handles candidate sourcing, multi-stage professional evaluations, trade validations, medical tests coordination, and fast government exit permits processing.",
        "We specialize in providing workforce solutions across diverse sectors including Hospitality, Commercial Construction, Manufacturing & Assembly, Logistics, Aviation, and Health Services. Our strategic partnerships extend through major GCC hubs (Saudi Arabia, UAE, Qatar, Kuwait) and East Asian markets."
      ]);
      setTrustQuoteState(cmsData.quotes?.trustQuote || "Trust is the foundational asset upon which international mobility succeeds or collapses.");

      // Mission & Vision
      setMissionTitleState(cmsData.missionVision?.missionTitle || "Our Mission");
      setMissionTextState(cmsData.missionVision?.missionText || "To match premier global employers with elite, verified Nepalese workforces swiftly and transparently, championing safe, compliant migration pathways with unrivaled integrity.");
      setVisionTitleState(cmsData.missionVision?.visionTitle || "Our Vision");
      setVisionTextState(cmsData.missionVision?.visionText || "To govern South Asia's benchmark of recruitment compliance, integrating modern screening automation to nurture prosperous communities and strengthen corporate partnerships.");

      // Office Hours
      setOfficeDaysState(cmsData.officeHours?.days || "Sunday to Friday");
      setOfficeHoursState(cmsData.officeHours?.hours || "9:00 AM – 5:00 PM");

      // Mobile Apps
      setMobileAppsState(cmsData.mobileApps || {
        android: { type: "none" },
        ios: { type: "none" }
      });

      // Services
      setServicesList(cmsData.servicesSection?.services || [
        { id: "sourcing", iconName: "Globe", slug: "Global Talent Sourcing", title: "Global Talent Sourcing & Mobilization", description: "Harnessing the unmatched work ethic of Nepalese labor across provinces. We specialize in sourcing highly disciplined workers tailored for specific international markets.", points: [ "Regional sourcing networks in all 7 Nepalese Provinces", "Targeted matching across Agricultural, Industrial, and Tech sectors", "Vast pre-verified talent database for rapid mobilization", "Ethical and compliant recruitment parameters" ], color: "from-blue-500/20 to-cyan-500/20 text-cyan-500", lightColor: "bg-cyan-50 text-[#0073aa] border-cyan-100" },
        { id: "screening", iconName: "Award", slug: "Skill Testing", title: "Vigorous Pre-Screening & Skills Testing", description: "Vetting competence through accredited trade-test centers. We verify skills before candidates progress to client evaluations.", points: [ "Partnership with state-certified vocational testing institutes", "Hands-on trade validation for mechanical, construction, and hospitality", "Language proficiency indices for destination countries", "Aptitude and pyschometric background checks" ], color: "from-purple-500/20 to-indigo-500/20 text-indigo-400", lightColor: "bg-indigo-50 text-indigo-700 border-indigo-150" },
        { id: "vetting", iconName: "ShieldCheck", slug: "Compliance & Vetting", title: "Medical & Compliance Cleanliness", description: "Facilitating full biometric and health screening via executive partner centers. Candidates meet GCC and JITCO medical eligibility standards perfectly.", points: [ "Accredited biochemical labs & diagnostic centers coordination", "Complete immunizations, PCR, and infectious disease protection", "Police clearance and official credential authentication", "Biometric fingerprint indices registration" ], color: "from-emerald-500/20 to-teal-500/20 text-emerald-400", lightColor: "bg-emerald-50 text-emerald-700 border-emerald-150" },
        { id: "seminar", iconName: "BookOpen", slug: "Familiarization", title: "Pre-Departure Orientation & Training", description: "Empowering candidates for success in host countries. Cultural training reduces friction and ensures immediate productivity upon deployment.", points: [ "Ministry-approved cultural orientation procedures", "Basic conversational languages (English, Japanese, Arabic)", "Safety and industrial hazard prevention manuals", "Digital financial literacy & savings plan orientations" ], color: "from-amber-500/20 to-orange-500/20 text-amber-400", lightColor: "bg-amber-50 text-amber-700 border-amber-150" },
        { id: "liaison", iconName: "FileCheck", slug: "Gov Liaison", title: "Government Liaison & Legal Visas", description: "Complete administration of regulatory guidelines of the Ministry of Labor & Department of Foreign Employment.", points: [ "Hassle-free application for statutory labor approvals", "Rapid Consular and Embassy coordination in Kathmandu", "Legal contracts endorsement & documentation safe custody", "Insurance plan provisioning & welfare fund enrollment" ], color: "from-rose-500/20 to-red-500/20 text-rose-400", lightColor: "bg-rose-50 text-[#e31e24] border-rose-150" },
        { id: "deployment", iconName: "Briefcase", slug: "Post-Mobilization", title: "Affiliate Support & Post-Deployment", description: "We remain your partner even after candidates deploy. Continuous welfare monitoring maintains solid retention and high productivity.", points: [ "Performance reviews and support feedback mechanisms", "Liaison matching for candidate welfare issues", "Contract prolongation and legal renewal assistance", "Returnee labor redeployment & capital reintegration" ], color: "from-pink-500/20 to-rose-500/20 text-pink-400", lightColor: "bg-pink-50 text-pink-700 border-pink-150" }
      ]);
      setWorkflowStepsList(cmsData.servicesSection?.workflowSteps || [
        { step: "01", title: "Demand Receipt", description: "Receipt of demand orders from overseas corporate affiliates, verified through government boards.", iconName: "FileSearch" },
        { step: "02", title: "Candidate Screening", description: "Sourcing across Nepal, followed immediately by robust vocational and trade evaluation.", iconName: "UserCheck" },
        { step: "03", title: "Medical Diagnostic", description: "Rigorous diagnostic checks to ensure 100% physical and psychiatric readiness.", iconName: "Heart" },
        { step: "04", title: "Embassy Visa Endorsement", description: "Seamless consular workflow for visa processing and authentic contract endorsement.", iconName: "Compass" },
        { step: "05", title: "Orientation & Flyout", description: "Pre-departure safety briefings, Department approval, and ticketing support.", iconName: "Plane" }
      ]);
      isStatesInitializedFromCmsRef.current = true;
    }
  }, [cmsData]);

  // Sync CMS clients list to localClients
  useEffect(() => {
    if (cmsData?.clients) {
      setLocalClients(cmsData.clients);
    } else {
      setLocalClients([]);
    }
  }, [cmsData?.clients]);

  // Partner Drag & Drop Reordering handlers
  const handlePartnerDragStart = (e: React.DragEvent, index: number) => {
    setDraggedPartnerIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handlePartnerDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedPartnerIndex === null || draggedPartnerIndex === index) return;

    const updated = [...localClients];
    const draggedItem = updated[draggedPartnerIndex];
    updated.splice(draggedPartnerIndex, 1);
    updated.splice(index, 0, draggedItem);

    setDraggedPartnerIndex(index);
    setLocalClients(updated);
  };

  const handlePartnerDragEnd = async () => {
    setDraggedPartnerIndex(null);
    try {
      await onSaveCMS({ ...cmsData, clients: localClients });
    } catch (err: any) {
      notifyError(`Failed to save partners order: ${err.message}`);
    }
  };

  // Sync CMS team list to localTeamMembers
  useEffect(() => {
    if (cmsData?.teamMembers) {
      setLocalTeamMembers(cmsData.teamMembers);
    } else {
      setLocalTeamMembers([]);
    }
  }, [cmsData?.teamMembers]);

  // Team Member Drag & Drop Reordering handlers
  const handleMemberDragStart = (e: React.DragEvent, index: number) => {
    setDraggedMemberIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleMemberDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedMemberIndex === null || draggedMemberIndex === index) return;

    const updated = [...localTeamMembers];
    const draggedItem = updated[draggedMemberIndex];
    updated.splice(draggedMemberIndex, 1);
    updated.splice(index, 0, draggedItem);

    setDraggedMemberIndex(index);
    setLocalTeamMembers(updated);
  };

  const handleMemberDragEnd = async () => {
    setDraggedMemberIndex(null);
    try {
      await onSaveCMS({ ...cmsData, teamMembers: localTeamMembers });
    } catch (err: any) {
      notifyError(`Failed to save team member order: ${err.message}`);
    }
  };

  // Gallery Drag & Drop Reordering handlers
  const handleGalleryDragStart = (e: React.DragEvent, index: number) => {
    setDraggedGalleryIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleGalleryDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedGalleryIndex === null || draggedGalleryIndex === index) return;

    const updated = [...localGallery];
    const draggedItem = updated[draggedGalleryIndex];
    updated.splice(draggedGalleryIndex, 1);
    updated.splice(index, 0, draggedItem);

    setDraggedGalleryIndex(index);
    setLocalGallery(updated);
  };

  const handleGalleryDragEnd = async () => {
    setDraggedGalleryIndex(null);
    try {
      // Re-map the order field for consistency
      const updatedWithOrder = localGallery.map((item, idx) => ({
        ...item,
        order: idx + 1
      }));
      setLocalGallery(updatedWithOrder);
      await onSaveCMS({ ...cmsData, gallery: updatedWithOrder });
    } catch (err: any) {
      notifyError(`Failed to save gallery order: ${err.message}`);
    }
  };

  // Sync CMS teamPhotoUrl to state
  useEffect(() => {
    setGroupPhotoUrl(cmsData?.teamPhotoUrl || "");
  }, [cmsData?.teamPhotoUrl]);

  // Sync CMS chairmanMessage details to state
  useEffect(() => {
    if (cmsData?.chairmanMessage) {
      setChairmanName(cmsData.chairmanMessage.name || "");
      setChairmanTitle(cmsData.chairmanMessage.title || "");
      setChairmanEmail(cmsData.chairmanMessage.email || "");
      setChairmanDob(cmsData.chairmanMessage.dob || "");
      setChairmanAvatarUrl(cmsData.chairmanMessage.avatarUrl || "");
      setChairmanSalutation(cmsData.chairmanMessage.salutation || "");
      setChairmanParagraphs(cmsData.chairmanMessage.paragraphs?.join("\n\n") || "");
    }
  }, [cmsData?.chairmanMessage]);

  // Sync CMS vacancies list to localVacancies
  useEffect(() => {
    if (cmsData?.vacancies) {
      setLocalVacancies(cmsData.vacancies);
    } else {
      setLocalVacancies([]);
    }
  }, [cmsData?.vacancies]);

  // Vacancy Drag & Drop Reordering handlers
  const handleVacancyDragStart = (e: React.DragEvent, index: number) => {
    setDraggedVacancyIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleVacancyDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedVacancyIndex === null || draggedVacancyIndex === index) return;

    const updated = [...localVacancies];
    const draggedItem = updated[draggedVacancyIndex];
    updated.splice(draggedVacancyIndex, 1);
    updated.splice(index, 0, draggedItem);

    setDraggedVacancyIndex(index);
    setLocalVacancies(updated);
  };

  const handleVacancyDragEnd = async () => {
    setDraggedVacancyIndex(null);
    try {
      await onSaveCMS({ ...cmsData, vacancies: localVacancies });
    } catch (err: any) {
      notifyError(`Failed to save vacancies order: ${err.message}`);
    }
  };

  // Sync CMS categoryGroups to localCategoryGroups
  useEffect(() => {
    if (cmsData?.categoryGroups) {
      setLocalCategoryGroups(cmsData.categoryGroups);
    } else {
      setLocalCategoryGroups([]);
    }
  }, [cmsData?.categoryGroups]);

  // Specialization Drag & Drop Reordering handlers
  const handleSpecializationDragStart = (e: React.DragEvent, index: number) => {
    setDraggedSpecializationIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleSpecializationDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedSpecializationIndex === null || draggedSpecializationIndex === index) return;

    const updated = [...localCategoryGroups];
    const draggedItem = updated[draggedSpecializationIndex];
    updated.splice(draggedSpecializationIndex, 1);
    updated.splice(index, 0, draggedItem);

    setDraggedSpecializationIndex(index);
    setLocalCategoryGroups(updated);
  };

  const handleSpecializationDragEnd = async () => {
    setDraggedSpecializationIndex(null);
    try {
      await onSaveCMS({ ...cmsData, categoryGroups: localCategoryGroups });
    } catch (err: any) {
      notifyError(`Failed to save specializations order: ${err.message}`);
    }
  };

  const moveSpecializationUp = async (index: number) => {
    if (index === 0) return;
    const updated = [...localCategoryGroups];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    setLocalCategoryGroups(updated);
    try {
      await onSaveCMS({ ...cmsData, categoryGroups: updated });
    } catch (err: any) {
      notifyError(`Failed to save specializations order: ${err.message}`);
    }
  };

  const moveSpecializationDown = async (index: number) => {
    if (index === localCategoryGroups.length - 1) return;
    const updated = [...localCategoryGroups];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    setLocalCategoryGroups(updated);
    try {
      await onSaveCMS({ ...cmsData, categoryGroups: updated });
    } catch (err: any) {
      notifyError(`Failed to save specializations order: ${err.message}`);
    }
  };

  const handleSaveCompanyDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyPhone.trim() || !companyEmail.trim() || !companyAddress.trim()) {
      notifyError("Phone number, primary email, and physical address are required.");
      return;
    }

    setIsSavingCompany(true);
    try {
      const updatedContactInfo = {
        ...cmsData.contactInfo,
        phone: companyPhone.trim(),
        alternatePhone: companyAltPhone.trim(),
        email: companyEmail.trim(),
        alternateEmail: companyAltEmail.trim(),
        address: companyAddress.trim(),
        postalBox: companyPostalBox.trim(),
        website: companyWebsite.trim(),
        facebook: companyFacebook.trim(),
        whatsapp: companyWhatsapp.trim(),
        googleMapLink: companyGoogleMapLink.trim(),
        googleMapEmbed: cleanMapEmbedUrl(companyGoogleMapEmbed),
      };

      // Brand save logic without companyMeta
      const parseTextToSections = (textStr: string) => {
        const paras = textStr.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
        return paras.map(para => {
          const lines = para.split("\n").map(l => l.trim()).filter(Boolean);
          if (lines.length > 0) {
            const firstLine = lines[0];
            const match = firstLine.match(/^(\d+(?:\.\d+)*\.?\s+.*)$/);
            if (match && lines.length > 1) {
              return {
                title: firstLine,
                content: lines.slice(1).join("\n")
              };
            } else {
              const digitMatch = firstLine.match(/^(\d+(?:\.\d+)*\.?\s+[^a-zA-Z]*[a-zA-Z]+(?:\s+[a-zA-Z]+)*)(?:\s*-\s*|\s*—\s*|\s*:\s*|\s|$)(.*)/);
              if (digitMatch) {
                return {
                  title: digitMatch[1].trim(),
                  content: (digitMatch[2] + (lines.slice(1).length ? "\n" + lines.slice(1).join("\n") : "")).trim()
                };
              }
            }
          }
          return {
            title: para.substring(0, 50) + (para.length > 50 ? "..." : ""),
            content: para
          };
        });
      };

      const updatedPrivacyPolicy = {
        documentId: privacyDocId.trim(),
        effectiveDate: privacyEffectiveDate.trim(),
        text: privacyText,
        sections: parseTextToSections(privacyText)
      };

      const updatedTermsConditions = {
        documentId: termsDocId.trim(),
        effectiveDate: termsEffectiveDate.trim(),
        text: termsText,
        sections: parseTextToSections(termsText)
      };

      await onSaveCMS({
        ...cmsData,
        contactInfo: updatedContactInfo,
        heroBgUrl: heroBgUrl.trim(),
        logoUrl: companyLogoUrl.trim(),
        establishedDate: companyEstablishedDate.trim(),
        privacyPolicy: updatedPrivacyPolicy,
        termsConditions: updatedTermsConditions
      });
      setIsCompanyDetailsDirty(false);
      triggerButtonSuccess("company-details");
      notifySuccess("Company contact, social details, privacy policy, and terms updated successfully site-wide!");
    } catch (err: any) {
      notifyError(`Failed to save company settings: ${err.message}`);
    } finally {
      setIsSavingCompany(false);
    }
  };

  // Notifications
  const handleSaveSiteSetupSection = async (section: typeof selectedSiteSetupSection) => {
    setIsSaving(true);
    try {
      let updatedData = { ...cmsData };

      const parseTextToSections = (textStr: string) => {
        const paras = textStr.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
        return paras.map(para => {
          const lines = para.split("\n").map(l => l.trim()).filter(Boolean);
          if (lines.length > 0) {
            const firstLine = lines[0];
            const match = firstLine.match(/^(\d+(?:\.\d+)*\.?\s+.*)$/);
            if (match && lines.length > 1) {
              return {
                title: firstLine,
                content: lines.slice(1).join("\n")
              };
            } else {
              const digitMatch = firstLine.match(/^(\d+(?:\.\d+)*\.?\s+[^a-zA-Z]*[a-zA-Z]+(?:\s+[a-zA-Z]+)*)(?:\s*-\s*|\s*—\s*|\s*:\s*|\s|$)(.*)/);
              if (digitMatch) {
                return {
                  title: digitMatch[1].trim(),
                  content: (digitMatch[2] + (lines.slice(1).length ? "\n" + lines.slice(1).join("\n") : "")).trim()
                };
              }
            }
          }
          return {
            title: para.substring(0, 50) + (para.length > 50 ? "..." : ""),
            content: para
          };
        });
      };

      if (section === "benchmark") {
        const estYear = getEstYear();
        const cleanedStats = benchmarkStats.map(stat => {
          if (stat.label?.toLowerCase().includes("years of excellence") || stat.desc?.toLowerCase().includes("established")) {
            return {
              ...stat,
              val: `${new Date().getFullYear() - estYear}+`,
              label: "Years of Excellence",
              desc: `Established in ${estYear}`
            };
          }
          return stat;
        });
        updatedData.ethicalBenchmark = {
          title: benchmarkTitle,
          description: benchmarkDesc,
          stats: cleanedStats
        };
      } else if (section === "procedures") {
        updatedData.sourcingProcedures = {
          title: proceduresTitle,
          description: proceduresDesc
        };
        // Re-assign order numbers dynamically based on their current array index to ensure sequential ordering
        updatedData.selectionSteps = selectionStepsList.map((step, idx) => ({
          ...step,
          order: idx + 1
        }));
      } else if (section === "partner-us") {
        updatedData.whyPartner = {
          title: partnerUsTitle,
          description: partnerUsDesc,
          cards: partnerUsCards
        };
      } else if (section === "privacy-policy") {
        updatedData.privacyPolicy = {
          documentId: privacyDocId.trim(),
          effectiveDate: privacyEffectiveDate.trim(),
          text: privacyText,
          sections: parseTextToSections(privacyText)
        };
      } else if (section === "terms-conditions") {
        updatedData.termsConditions = {
          documentId: termsDocId.trim(),
          effectiveDate: termsEffectiveDate.trim(),
          text: termsText,
          sections: parseTextToSections(termsText)
        };
      } else if (section === "csr") {
        updatedData.csrContent = {
          title: csrTitle.trim(),
          subtitle: csrSubtitle.trim(),
          text: csrText,
          sections: parseTextToSections(csrText)
        };
      } else if (section === "introduction") {
        updatedData.introduction = {
          description: introDesc,
          headline: introHeadline,
          paragraphs: introParagraphs
        };
        updatedData.quotes = {
          ...cmsData.quotes,
          trustQuote: trustQuoteState
        };
      } else if (section === "mission-vision") {
        updatedData.missionVision = {
          missionTitle: missionTitleState,
          missionText: missionTextState,
          visionTitle: visionTitleState,
          visionText: visionTextState
        };
      } else if (section === "services-workflow") {
        updatedData.servicesSection = {
          services: servicesList,
          workflowSteps: workflowStepsList
        };
      } else if (section === "office-hours") {
        updatedData.officeHours = {
          days: officeDaysState,
          hours: officeHoursState
        };
      } else if (section === "mobile-apps") {
        updatedData.mobileApps = mobileAppsState;
      }

      await onSaveCMS(updatedData);
      triggerButtonSuccess(`site-setup-${section}`);
      notifySuccess("Site content updated successfully site-wide!");
    } catch (err: any) {
      notifyError(`Failed to save section: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleVerifyAndSaveSiteSetup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!siteSetupPassword) {
      setSiteSetupPasswordError("Please enter your administrator password.");
      return;
    }
    setIsVerifyingSiteSetupPassword(true);
    setSiteSetupPasswordError("");
    try {
      const token = sessionStorage.getItem("asialink_admin_token");
      const res = await fetch("/api/admin/verify-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ password: siteSetupPassword })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const pending = pendingSiteSetupSave;
        setPendingSiteSetupSave(null);
        if (pending) {
          if (pending.type === "section" && pending.section) {
            await handleSaveSiteSetupSection(pending.section);
          } else if (pending.type === "specialization") {
            await saveSpecialization();
          }
        }
      } else {
        setSiteSetupPasswordError(data.error || "Incorrect administrator password.");
      }
    } catch (err: any) {
      setSiteSetupPasswordError(`Verification failed: ${err.message}`);
    } finally {
      setIsVerifyingSiteSetupPassword(false);
    }
  };

  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [showPdfDeleteConfirm, setShowPdfDeleteConfirm] = useState(false);
  const errorTimeoutRef = useRef<any>(null);

  // Track temporary uploaded file attachments during editing sessions to prevent orphaned files on discard
  const [tempFiles, setTempFiles] = useState<string[]>([]);

  const discardTempFiles = async (filesToDelete: string[]) => {
    if (!filesToDelete || filesToDelete.length === 0) return;
    const token = sessionStorage.getItem("asialink_admin_token") || "";
    for (const fileUrl of filesToDelete) {
      try {
        await fetch("/api/delete-file", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({ fileUrl })
        });
        console.log(`[FILE CLEANUP] Cleaned up unused temp upload: ${fileUrl}`);
      } catch (err) {
        console.log(`[FILE CLEANUP] Failed to delete temp file ${fileUrl}:`, err);
      }
    }
  };

  // Loading States
  const [isSaving, setIsSaving] = useState(false);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [pdfDeleting, setPdfDeleting] = useState(false);
  const [pdfUploadStatus, setPdfUploadStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [pdfUploadErrorMsg, setPdfUploadErrorMsg] = useState("");

  // Edit / Add States
  const [editingDemand, setEditingDemand] = useState<Partial<Vacancy> | null>(null);
  const [requiredDocsInput, setRequiredDocsInput] = useState("");
  const lastEditingIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (editingDemand) {
      if (editingDemand.id !== lastEditingIdRef.current) {
        lastEditingIdRef.current = editingDemand.id;
        const docs = editingDemand.requiredDocuments || [];
        setRequiredDocsInput(docs.join(", "));
      }
    } else {
      lastEditingIdRef.current = undefined;
      setRequiredDocsInput("");
    }
  }, [editingDemand]);
  const [editingNotice, setEditingNotice] = useState<Partial<Notice> | null>(null);
  const [editingPartner, setEditingPartner] = useState<Partial<ClientLogo> | null>(null);
  const [editingMember, setEditingMember] = useState<Partial<TeamMember> | null>(null);
  const [isManualMemberDob, setIsManualMemberDob] = useState(false);

  // Team Member DOB parts
  const memberDob = editingMember?.dob || "";
  const memberParts = memberDob ? memberDob.split("-") : [];
  const memberDobYear = memberParts[0] || "";
  const memberDobMonth = memberParts[1] || "";
  const memberDobDay = memberParts[2] || "";

  const updateMemberDob = (y: string, m: string, d: string) => {
    if (editingMember) {
      if (!y && !m && !d) {
        setEditingMember({ ...editingMember, dob: "" });
      } else {
        setEditingMember({ ...editingMember, dob: `${y || ""}-${m || ""}-${d || ""}` });
      }
    }
  };

  const [editingGalleryItem, setEditingGalleryItem] = useState<Partial<GalleryItem> | null>(null);
  const [editingSpecialization, setEditingSpecialization] = useState<Partial<RecruitedCategoryGroup> | null>(null);
  const [specializationCategoriesInput, setSpecializationCategoriesInput] = useState("");
  const [specializationSearch, setSpecializationSearch] = useState("");
  const [localGallery, setLocalGallery] = useState<GalleryItem[]>([]);
  const [draggedGalleryIndex, setDraggedGalleryIndex] = useState<number | null>(null);

  // Drag-and-drop sorting state for prestigious partners
  const [draggedPartnerIndex, setDraggedPartnerIndex] = useState<number | null>(null);
  const [localClients, setLocalClients] = useState<ClientLogo[]>([]);

  // Our Branches state variables and handlers
  const [localBranches, setLocalBranches] = useState<Branch[]>([]);
  const [editingBranch, setEditingBranch] = useState<Partial<Branch> | null>(null);
  const [branchSearch, setBranchSearch] = useState("");
  const [draggedBranchIndex, setDraggedBranchIndex] = useState<number | null>(null);

  // Our Branches state variables and handlers

  useEffect(() => {
    if (cmsData?.branches) {
      setLocalBranches(cmsData.branches);
    } else {
      setLocalBranches([]);
    }
  }, [cmsData?.branches]);

  const handleBranchDragStart = (e: React.DragEvent, index: number) => {
    setDraggedBranchIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleBranchDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedBranchIndex === null || draggedBranchIndex === index) return;
    const updated = [...localBranches];
    const draggedItem = updated[draggedBranchIndex];
    updated.splice(draggedBranchIndex, 1);
    updated.splice(index, 0, draggedItem);
    setDraggedBranchIndex(index);
    setLocalBranches(updated);
  };

  const handleBranchDragEnd = async () => {
    setDraggedBranchIndex(null);
    try {
      await onSaveCMS({ ...cmsData, branches: localBranches });
    } catch (err: any) {
      notifyError(`Failed to save branches order: ${err.message}`);
    }
  };

  const saveBranch = async () => {
    if (!editingBranch || !editingBranch.name || !editingBranch.address) {
      notifyError("Branch Name and Physical Address are strictly required.");
      return;
    }
    setIsSaving(true);
    try {
      let updatedBranches = [...localBranches];
      if (editingBranch.id) {
        const idx = updatedBranches.findIndex(b => b.id === editingBranch.id);
        if (idx !== -1) {
          updatedBranches[idx] = { 
            ...updatedBranches[idx], 
            ...editingBranch,
            createdAt: editingBranch.createdAt || new Date().toISOString()
          } as Branch;
        }
      } else {
        const newBranch: Branch = {
          ...editingBranch,
          id: `br-${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          createdAt: new Date().toISOString()
        } as Branch;
        updatedBranches.push(newBranch);
      }

      cleanupUnusedTempFiles(editingBranch?.contactPersonPhotoUrl);
      await onSaveCMS({
        ...cmsData,
        branches: updatedBranches
      });
      setEditingBranch(null);
      notifySuccess("Branch details saved successfully!");
    } catch (err: any) {
      notifyError(`Failed to save branch: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteBranch = async (id: string) => {
    setIsSaving(true);
    try {
      const branchToDelete = localBranches.find(b => b.id === id);
      if (branchToDelete && branchToDelete.contactPersonPhotoUrl) {
        discardTempFiles([branchToDelete.contactPersonPhotoUrl]);
      }
      const updatedBranches = localBranches.filter(b => b.id !== id);
      await onSaveCMS({
        ...cmsData,
        branches: updatedBranches
      });
      notifySuccess("Branch deleted successfully.");
    } catch (err: any) {
      notifyError(`Failed to delete branch: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Drag-and-drop sorting state for team members
  const [draggedMemberIndex, setDraggedMemberIndex] = useState<number | null>(null);
  const [localTeamMembers, setLocalTeamMembers] = useState<TeamMember[]>([]);

  // Drag-and-drop sorting state for active demands
  const [draggedVacancyIndex, setDraggedVacancyIndex] = useState<number | null>(null);
  const [localVacancies, setLocalVacancies] = useState<Vacancy[]>([]);
  const [draggedSpecializationIndex, setDraggedSpecializationIndex] = useState<number | null>(null);
  const [localCategoryGroups, setLocalCategoryGroups] = useState<RecruitedCategoryGroup[]>([]);

  // Drag-and-drop sorting state for Site Setup lists
  const [draggedServiceIndex, setDraggedServiceIndex] = useState<number | null>(null);
  const [draggedWorkflowStepIndex, setDraggedWorkflowStepIndex] = useState<number | null>(null);
  const [draggedBenchmarkStatIndex, setDraggedBenchmarkStatIndex] = useState<number | null>(null);
  const [draggedSelectionStepIndex, setDraggedSelectionStepIndex] = useState<number | null>(null);
  const [draggedPartnerUsCardIndex, setDraggedPartnerUsCardIndex] = useState<number | null>(null);

  const handleServiceDragStart = (e: React.DragEvent, index: number) => {
    setDraggedServiceIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleServiceDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedServiceIndex === null || draggedServiceIndex === index) return;
    const updated = [...servicesList];
    const draggedItem = updated[draggedServiceIndex];
    updated.splice(draggedServiceIndex, 1);
    updated.splice(index, 0, draggedItem);
    setDraggedServiceIndex(index);
    setServicesList(updated);
  };

  const handleServiceDragEnd = () => {
    setDraggedServiceIndex(null);
  };

  const handleWorkflowStepDragStart = (e: React.DragEvent, index: number) => {
    setDraggedWorkflowStepIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleWorkflowStepDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedWorkflowStepIndex === null || draggedWorkflowStepIndex === index) return;
    const updated = [...workflowStepsList];
    const draggedItem = updated[draggedWorkflowStepIndex];
    updated.splice(draggedWorkflowStepIndex, 1);
    updated.splice(index, 0, draggedItem);
    const reindexed = updated.map((item, idx) => ({
      ...item,
      step: String(idx + 1).padStart(2, "0")
    }));
    setDraggedWorkflowStepIndex(index);
    setWorkflowStepsList(reindexed);
  };

  const handleWorkflowStepDragEnd = () => {
    setDraggedWorkflowStepIndex(null);
  };

  const handleBenchmarkStatDragStart = (e: React.DragEvent, index: number) => {
    setDraggedBenchmarkStatIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleBenchmarkStatDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedBenchmarkStatIndex === null || draggedBenchmarkStatIndex === index) return;
    const updated = [...benchmarkStats];
    const draggedItem = updated[draggedBenchmarkStatIndex];
    updated.splice(draggedBenchmarkStatIndex, 1);
    updated.splice(index, 0, draggedItem);
    setDraggedBenchmarkStatIndex(index);
    setBenchmarkStats(updated);
  };

  const handleBenchmarkStatDragEnd = () => {
    setDraggedBenchmarkStatIndex(null);
  };

  const handleSelectionStepDragStart = (e: React.DragEvent, index: number) => {
    setDraggedSelectionStepIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleSelectionStepDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedSelectionStepIndex === null || draggedSelectionStepIndex === index) return;
    const updated = [...selectionStepsList];
    const draggedItem = updated[draggedSelectionStepIndex];
    updated.splice(draggedSelectionStepIndex, 1);
    updated.splice(index, 0, draggedItem);
    setDraggedSelectionStepIndex(index);
    setSelectionStepsList(updated);
  };

  const handleSelectionStepDragEnd = () => {
    setDraggedSelectionStepIndex(null);
  };

  const handlePartnerUsCardDragStart = (e: React.DragEvent, index: number) => {
    setDraggedPartnerUsCardIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handlePartnerUsCardDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedPartnerUsCardIndex === null || draggedPartnerUsCardIndex === index) return;
    const updated = [...partnerUsCards];
    const draggedItem = updated[draggedPartnerUsCardIndex];
    updated.splice(draggedPartnerUsCardIndex, 1);
    updated.splice(index, 0, draggedItem);
    setDraggedPartnerUsCardIndex(index);
    setPartnerUsCards(updated);
  };

  const handlePartnerUsCardDragEnd = () => {
    setDraggedPartnerUsCardIndex(null);
  };
  const [expandedVacancyId, setExpandedVacancyId] = useState<string | null>(null);
  const [viewingVacancyAppsId, setViewingVacancyAppsId] = useState<string | null>(null);
  const [candidateSearchQuery, setCandidateSearchQuery] = useState("");

  // Team Photo state
  const [groupPhotoUrl, setGroupPhotoUrl] = useState(cmsData.teamPhotoUrl || "");

  // Chairman details states
  const [chairmanName, setChairmanName] = useState(cmsData.chairmanMessage?.name || "");
  const [chairmanTitle, setChairmanTitle] = useState(cmsData.chairmanMessage?.title || "");
  const [chairmanEmail, setChairmanEmail] = useState(cmsData.chairmanMessage?.email || "");
  const [chairmanDob, setChairmanDob] = useState(cmsData.chairmanMessage?.dob || "");
  const [isManualChairmanDob, setIsManualChairmanDob] = useState(false);

  // Chairman DOB parts
  const chairmanParts = chairmanDob ? chairmanDob.split("-") : [];
  const chairmanDobYear = chairmanParts[0] || "";
  const chairmanDobMonth = chairmanParts[1] || "";
  const chairmanDobDay = chairmanParts[2] || "";

  const updateChairmanDob = (y: string, m: string, d: string) => {
    if (!y && !m && !d) {
      setChairmanDob("");
    } else {
      setChairmanDob(`${y || ""}-${m || ""}-${d || ""}`);
    }
  };

  const [chairmanAvatarUrl, setChairmanAvatarUrl] = useState(cmsData.chairmanMessage?.avatarUrl || "");
  const [chairmanSalutation, setChairmanSalutation] = useState(cmsData.chairmanMessage?.salutation || "");
  const [chairmanParagraphs, setChairmanParagraphs] = useState(cmsData.chairmanMessage?.paragraphs?.join("\n\n") || "");

  // Automatically cleanup any temporary files uploaded in this session if all edit forms are closed/discarded without saving
  useEffect(() => {
    if (!editingDemand && !editingNotice && !editingPartner && !editingBranch && !editingMember && !editingGalleryItem) {
      if (tempFiles.length > 0) {
        // Collect URLs that are currently set in any active CMS editing states
        const activeUrls = new Set<string>();
        if (chairmanAvatarUrl) activeUrls.add(chairmanAvatarUrl);
        if (groupPhotoUrl) activeUrls.add(groupPhotoUrl);

        const toDelete = tempFiles.filter(url => !activeUrls.has(url));
        if (toDelete.length > 0) {
          discardTempFiles(toDelete);
        }
        
        // Retain only those temp files that are actively used
        setTempFiles(prev => prev.filter(url => activeUrls.has(url)));
      }
    }
  }, [editingDemand, editingNotice, editingPartner, editingBranch, editingMember, editingGalleryItem, tempFiles, chairmanAvatarUrl, groupPhotoUrl]);

  // Helper to extract YouTube video ID
  const getYouTubeVideoId = (url: string): string | null => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const isAllFieldsBlank = (item: any, type: string) => {
    if (!item) return true;
    switch (type) {
      case "branch":
        return !(
          (item.name && item.name.trim()) ||
          (item.address && item.address.trim()) ||
          (item.email && item.email.trim()) ||
          (item.contactNo && item.contactNo.trim()) ||
          (item.contactPersonName && item.contactPersonName.trim()) ||
          (item.contactPersonPhone && item.contactPersonPhone.trim()) ||
          (item.googleMapUrl && item.googleMapUrl.trim()) ||
          (item.contactPersonPhotoUrl && item.contactPersonPhotoUrl.trim())
        );
      case "demand": {
        const subJobs = item.subJobs || [];
        const hasSubJobs = subJobs.some((sj: any) => 
          (sj.jobTitle && sj.jobTitle.trim()) || 
          (sj.salary && sj.salary.trim()) || 
          sj.positionsMale || 
          sj.positionsFemale
        );
        return !(
          (item.title && item.title.trim()) ||
          (item.companyName && item.companyName.trim()) ||
          (item.location && item.location.trim()) ||
          (item.recruitmentQuotaCode && item.recruitmentQuotaCode.trim()) ||
          (item.termsAndConditions && item.termsAndConditions.trim()) ||
          (item.demandLetterUrl && item.demandLetterUrl.trim()) ||
          hasSubJobs
        );
      }
      case "notice":
        return !(
          (item.title && item.title.trim()) ||
          (item.description && item.description.trim()) ||
          (item.imageUrl && item.imageUrl.trim())
        );
      case "partner":
        return !(
          (item.name && item.name.trim()) ||
          (item.industry && item.industry.trim()) ||
          (item.logoUrl && item.logoUrl.trim()) ||
          (item.website && item.website.trim()) ||
          (item.description && item.description.trim())
        );
      case "member":
        return !(
          (item.name && item.name.trim()) ||
          (item.role && item.role.trim()) ||
          (item.shortDescription && item.shortDescription.trim()) ||
          (item.photoUrl && item.photoUrl.trim()) ||
          (item.email && item.email.trim()) ||
          (item.phone && item.phone.trim()) ||
          (item.dob && item.dob.trim())
        );
      case "galleryItem":
        return !(
          (item.title && item.title.trim()) ||
          (item.description && item.description.trim()) ||
          (item.imageUrl && item.imageUrl.trim()) ||
          (item.youtubeUrl && item.youtubeUrl.trim())
        );
      case "specialization":
        return !(
          (item.title && item.title.trim()) ||
          (item.sourcingClassification && item.sourcingClassification.trim()) ||
          (specializationCategoriesInput && specializationCategoriesInput.trim())
        );
      default:
        return false;
    }
  };

  const getUpdatedCMSDataWithEditing = () => {
    let currentCMS = JSON.parse(JSON.stringify(cmsData || {}));

    // 1. Branch
    if (editingBranch && !isAllFieldsBlank(editingBranch, "branch")) {
      let updatedBranches = [...(currentCMS.branches || [])];
      if (editingBranch.id) {
        const idx = updatedBranches.findIndex((b: any) => b.id === editingBranch.id);
        if (idx !== -1) {
          updatedBranches[idx] = { 
            ...updatedBranches[idx], 
            ...editingBranch,
            createdAt: editingBranch.createdAt || new Date().toISOString()
          };
        }
      } else {
        const newBranch = {
          ...editingBranch,
          id: `br-${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          createdAt: new Date().toISOString()
        };
        updatedBranches.push(newBranch);
      }
      currentCMS.branches = updatedBranches;
    }

    // 2. Demand
    if (editingDemand && !isAllFieldsBlank(editingDemand, "demand")) {
      const vacancies = [...(currentCMS.vacancies || [])];
      const subJobs = editingDemand.subJobs || [];
      let calculatedPositionsMale = Number(editingDemand.positionsMale) || 0;
      let calculatedPositionsFemale = Number(editingDemand.positionsFemale) || 0;
      let calculatedSalary = editingDemand.salary || "Negotiable/Based on experience";

      if (subJobs.length > 0) {
        calculatedPositionsMale = subJobs.reduce((sum, sj) => sum + (Number(sj.positionsMale) || 0), 0);
        calculatedPositionsFemale = subJobs.reduce((sum, sj) => sum + (Number(sj.positionsFemale) || 0), 0);
        const salaries = Array.from(new Set(subJobs.map(sj => sj.salary.trim()).filter(Boolean)));
        if (salaries.length === 1) {
          calculatedSalary = salaries[0];
        } else if (salaries.length > 1) {
          calculatedSalary = salaries.join(" / ");
        }
      }

      const updatedDemand = {
        ...editingDemand,
        positionsMale: calculatedPositionsMale,
        positionsFemale: calculatedPositionsFemale,
        salary: calculatedSalary,
        subJobs,
        ageMin: editingDemand.ageMin !== undefined && (editingDemand.ageMin as any) !== "" ? Number(editingDemand.ageMin) : undefined,
        ageMax: editingDemand.ageMax !== undefined && (editingDemand.ageMax as any) !== "" ? Number(editingDemand.ageMax) : undefined,
      };

      if (editingDemand.id) {
        const idx = vacancies.findIndex((v: any) => v.id === editingDemand.id);
        if (idx !== -1) {
          vacancies[idx] = { ...vacancies[idx], ...updatedDemand };
        }
      } else {
        const newDemand = {
          id: `vac-${Date.now()}`,
          title: updatedDemand.title || "",
          companyName: updatedDemand.companyName || "",
          location: updatedDemand.location || "GCC",
          positionsMale: updatedDemand.positionsMale,
          positionsFemale: updatedDemand.positionsFemale,
          salary: updatedDemand.salary,
          foodAllowance: updatedDemand.foodAllowance || "Provided",
          duration: updatedDemand.duration || "2 Years",
          workingHours: updatedDemand.workingHours || "8 hours/day",
          workingDays: Number(updatedDemand.workingDays) || 6,
          recruitmentQuotaCode: updatedDemand.recruitmentQuotaCode || "",
          active: updatedDemand.active !== false,
          requiredDocuments: updatedDemand.requiredDocuments || ["Passport", "Bio Profile"],
          demandLetterUrl: updatedDemand.demandLetterUrl || "",
          termsAndConditions: updatedDemand.termsAndConditions || "",
          subJobs: updatedDemand.subJobs,
          ageMin: updatedDemand.ageMin,
          ageMax: updatedDemand.ageMax
        };
        vacancies.unshift(newDemand);
      }
      currentCMS.vacancies = vacancies;
    }

    // 3. Notice
    if (editingNotice && !isAllFieldsBlank(editingNotice, "notice")) {
      const notices = [...(currentCMS.notices || [])];
      if (editingNotice.id) {
        const idx = notices.findIndex((n: any) => n.id === editingNotice.id);
        if (idx !== -1) {
          notices[idx] = { ...notices[idx], ...editingNotice };
        }
      } else {
        const newNotice = {
          id: `n-${Date.now()}`,
          title: editingNotice.title || "",
          description: editingNotice.description || "",
          tag: editingNotice.tag || "Compliance",
          color: editingNotice.color || "text-cyan-500 bg-cyan-500/10 border-cyan-500/20",
          date: editingNotice.date || new Date().toISOString().split("T")[0],
          imageUrl: editingNotice.imageUrl || undefined
        };
        notices.unshift(newNotice);
      }
      currentCMS.notices = notices;
    }

    // 4. Partner
    if (editingPartner && !isAllFieldsBlank(editingPartner, "partner")) {
      const clients = [...(currentCMS.clients || [])];
      if (editingPartner.id) {
        const idx = clients.findIndex((c: any) => c.id === editingPartner.id);
        if (idx !== -1) {
          clients[idx] = { ...clients[idx], ...editingPartner };
        }
      } else {
        const newPartner = {
          id: `c-logo-${Date.now()}`,
          name: editingPartner.name || "",
          industry: editingPartner.industry || "",
          logoUrl: editingPartner.logoUrl || "",
          website: editingPartner.website || "",
          description: editingPartner.description || ""
        };
        clients.push(newPartner);
      }
      currentCMS.clients = clients;
    }

    // 5. Member
    if (editingMember && !isAllFieldsBlank(editingMember, "member")) {
      const teamMembers = [...(currentCMS.teamMembers || [])];
      if (editingMember.id) {
        const idx = teamMembers.findIndex((m: any) => m.id === editingMember.id);
        if (idx !== -1) {
          teamMembers[idx] = { ...teamMembers[idx], ...editingMember };
        }
      } else {
        const newMember = {
          id: `m-${Date.now()}`,
          name: editingMember.name || "",
          role: editingMember.role || "",
          shortDescription: editingMember.shortDescription || "",
          photoUrl: editingMember.photoUrl || "",
          email: editingMember.email || "",
          phone: editingMember.phone || "",
          dob: editingMember.dob || ""
        };
        teamMembers.push(newMember);
      }
      currentCMS.teamMembers = teamMembers;
    }

    // 6. GalleryItem
    if (editingGalleryItem && !isAllFieldsBlank(editingGalleryItem, "galleryItem")) {
      const gallery = [...(currentCMS.gallery || [])];
      let finalItem = { ...editingGalleryItem };
      if (!finalItem.imageUrl && finalItem.youtubeUrl) {
        const ytId = getYouTubeVideoId(finalItem.youtubeUrl);
        if (ytId) {
          finalItem.imageUrl = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
        }
      }
      if (finalItem.id) {
        const idx = gallery.findIndex((g: any) => g.id === finalItem.id);
        if (idx !== -1) {
          gallery[idx] = { ...gallery[idx], ...finalItem };
        }
      } else {
        const newItem = {
          ...finalItem,
          id: `gal-${Date.now()}`,
          order: gallery.length + 1
        };
        gallery.push(newItem);
      }
      currentCMS.gallery = gallery;
    }

    // 7. Specialization
    if (editingSpecialization && !isAllFieldsBlank(editingSpecialization, "specialization")) {
      const categoryGroups = [...(currentCMS.categoryGroups || [])];
      const categories = specializationCategoriesInput
        .split("\n")
        .map(c => c.trim())
        .filter(Boolean);

      const updatedGroup = {
        ...editingSpecialization,
        title: editingSpecialization.title || "Untitled Specialization",
        categories,
        sourcingClassification: editingSpecialization.sourcingClassification
      };

      if (editingSpecialization.id) {
        const idx = categoryGroups.findIndex((cg: any) => cg.id === editingSpecialization.id);
        if (idx !== -1) {
          categoryGroups[idx] = { ...categoryGroups[idx], ...updatedGroup };
        }
      } else {
        const newGroup = {
          id: `cg-${Date.now()}`,
          title: updatedGroup.title || "Untitled Specialization",
          categories: updatedGroup.categories || [],
          sourcingClassification: updatedGroup.sourcingClassification || "",
          hidden: false
        };
        categoryGroups.push(newGroup);
      }
      currentCMS.categoryGroups = categoryGroups;
    }

    // 8. Chairman message
    const isChairmanChanged = 
      chairmanName !== (currentCMS.chairmanMessage?.name || "") ||
      chairmanTitle !== (currentCMS.chairmanMessage?.title || "") ||
      chairmanEmail !== (currentCMS.chairmanMessage?.email || "") ||
      chairmanDob !== (currentCMS.chairmanMessage?.dob || "") ||
      chairmanAvatarUrl !== (currentCMS.chairmanMessage?.avatarUrl || "") ||
      chairmanSalutation !== (currentCMS.chairmanMessage?.salutation || "") ||
      chairmanParagraphs !== (currentCMS.chairmanMessage?.paragraphs?.join("\n\n") || "");

    if (isChairmanChanged) {
      const updatedChairman = {
        ...currentCMS.chairmanMessage,
        name: chairmanName,
        title: chairmanTitle,
        email: chairmanEmail,
        dob: chairmanDob,
        avatarUrl: chairmanAvatarUrl,
        salutation: chairmanSalutation,
        paragraphs: chairmanParagraphs.split("\n").map(p => p.trim()).filter(p => p.length > 0)
      };
      currentCMS.chairmanMessage = updatedChairman;
    }

    // 8.5 Team Photo
    const isTeamPhotoChanged = groupPhotoUrl !== (currentCMS.teamPhotoUrl || "");
    if (isTeamPhotoChanged) {
      currentCMS.teamPhotoUrl = groupPhotoUrl;
    }

    // 9. Company Details
    if (isCompanyDetailsDirty) {
      const updatedContactInfo = {
        ...currentCMS.contactInfo,
        phone: companyPhone.trim(),
        alternatePhone: companyAltPhone.trim(),
        email: companyEmail.trim(),
        alternateEmail: companyAltEmail.trim(),
        address: companyAddress.trim(),
        postalBox: companyPostalBox.trim(),
        website: companyWebsite.trim(),
        facebook: companyFacebook.trim(),
        whatsapp: companyWhatsapp.trim(),
        googleMapLink: companyGoogleMapLink.trim(),
        googleMapEmbed: cleanMapEmbedUrl(companyGoogleMapEmbed),
      };
      currentCMS.contactInfo = updatedContactInfo;
    }

    return currentCMS;
  };

  const handleAutoSave = async () => {
    // Prevent auto-saves if states have not finished initializing or CMS has not loaded yet
    if (!(window as any).__isCmsDataFetched || !isStatesInitializedFromCmsRef.current) {
      console.log("[AUTOSAVE] Skipping background auto-save: CMS data not fully fetched or states not initialized.");
      return;
    }

    const hasActiveEdits = 
      (editingBranch && !isAllFieldsBlank(editingBranch, "branch")) || 
      (editingDemand && !isAllFieldsBlank(editingDemand, "demand")) || 
      (editingNotice && !isAllFieldsBlank(editingNotice, "notice")) || 
      (editingPartner && !isAllFieldsBlank(editingPartner, "partner")) || 
      (editingMember && !isAllFieldsBlank(editingMember, "member")) || 
      (editingGalleryItem && !isAllFieldsBlank(editingGalleryItem, "galleryItem")) || 
      (editingSpecialization && !isAllFieldsBlank(editingSpecialization, "specialization"));

    const isChairmanChanged = 
      chairmanName !== (cmsData.chairmanMessage?.name || "") ||
      chairmanTitle !== (cmsData.chairmanMessage?.title || "") ||
      chairmanEmail !== (cmsData.chairmanMessage?.email || "") ||
      chairmanDob !== (cmsData.chairmanMessage?.dob || "") ||
      chairmanAvatarUrl !== (cmsData.chairmanMessage?.avatarUrl || "") ||
      chairmanSalutation !== (cmsData.chairmanMessage?.salutation || "") ||
      chairmanParagraphs !== (cmsData.chairmanMessage?.paragraphs?.join("\n\n") || "");

    const isTeamPhotoChanged = groupPhotoUrl !== (cmsData.teamPhotoUrl || "");

    const isCompanyDetailsChanged = isCompanyDetailsDirty;

    if (hasActiveEdits || isChairmanChanged || isTeamPhotoChanged || isCompanyDetailsChanged) {
      try {
        const updatedData = getUpdatedCMSDataWithEditing();
        await onSaveCMS(updatedData);
        console.log("[AUTOSAVE] Automatically preserved active editing session data successfully.");
      } catch (err) {
        console.log("[AUTOSAVE] Failed to auto-save progress:", err);
      }
    }

    setEditingBranch(null);
    setEditingDemand(null);
    setEditingNotice(null);
    setEditingPartner(null);
    setEditingMember(null);
    setEditingGalleryItem(null);
    setEditingSpecialization(null);
  };

  const switchTab = async (tabId: typeof activeTab) => {
    await handleAutoSave();
    setActiveTab(tabId);
  };

  const handleCancelBranch = () => {
    if (editingBranch && editingBranch.contactPersonPhotoUrl) {
      notifyError("Without removing the uploaded attachment, you cannot discard editing. Please remove the attachment first.");
      return;
    }
    setEditingBranch(null);
  };

  const handleCancelDemand = () => {
    if (editingDemand && editingDemand.demandLetterUrl) {
      notifyError("Without removing the uploaded attachment, you cannot discard editing. Please remove the attachment first.");
      return;
    }
    setEditingDemand(null);
  };

  const handleCancelNotice = () => {
    if (editingNotice && editingNotice.imageUrl) {
      notifyError("Without removing the uploaded attachment, you cannot discard editing. Please remove the attachment first.");
      return;
    }
    setEditingNotice(null);
  };

  const handleCancelPartner = () => {
    if (editingPartner && editingPartner.logoUrl) {
      notifyError("Without removing the uploaded attachment, you cannot discard editing. Please remove the attachment first.");
      return;
    }
    setEditingPartner(null);
  };

  const handleCancelMember = () => {
    if (editingMember && editingMember.photoUrl) {
      notifyError("Without removing the uploaded attachment, you cannot discard editing. Please remove the attachment first.");
      return;
    }
    setEditingMember(null);
  };

  const handleCancelGalleryItem = () => {
    if (editingGalleryItem && editingGalleryItem.imageUrl && !editingGalleryItem.imageUrl.startsWith("https://img.youtube.com/")) {
      notifyError("Without removing the uploaded attachment, you cannot discard editing. Please remove the attachment first.");
      return;
    }
    setEditingGalleryItem(null);
  };

  const handleCancelSpecialization = () => {
    setEditingSpecialization(null);
    setSpecializationCategoriesInput("");
  };

  const latestCMSDataRef = useRef<any>(null);
  const isStatesInitializedFromCmsRef = useRef<boolean>(false);
  const lastActiveRef = useRef<number>(Date.now());

  useEffect(() => {
    latestCMSDataRef.current = {
      editingBranch,
      editingDemand,
      editingNotice,
      editingPartner,
      editingMember,
      editingGalleryItem,
      editingSpecialization,
      chairmanName,
      chairmanTitle,
      chairmanEmail,
      chairmanDob,
      chairmanAvatarUrl,
      chairmanSalutation,
      chairmanParagraphs,
      companyPhone,
      companyAltPhone,
      companyEmail,
      companyAltEmail,
      companyAddress,
      companyPostalBox,
      companyWebsite,
      companyFacebook,
      companyWhatsapp,
      companyGoogleMapLink,
      companyGoogleMapEmbed,
      isCompanyDetailsDirty,
      specializationCategoriesInput,
      groupPhotoUrl,
      cmsData
    };
  });

  const getUpdatedCMSDataWithLatestEditing = (latest: any) => {
    let currentCMS = JSON.parse(JSON.stringify(latest.cmsData || {}));

    // 1. Branch
    if (latest.editingBranch && !isAllFieldsBlank(latest.editingBranch, "branch")) {
      let updatedBranches = [...(currentCMS.branches || [])];
      if (latest.editingBranch.id) {
        const idx = updatedBranches.findIndex((b: any) => b.id === latest.editingBranch.id);
        if (idx !== -1) {
          updatedBranches[idx] = { 
            ...updatedBranches[idx], 
            ...latest.editingBranch,
            createdAt: latest.editingBranch.createdAt || new Date().toISOString()
          };
        }
      } else {
        const newBranch = {
          ...latest.editingBranch,
          id: `br-${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          createdAt: new Date().toISOString()
        };
        updatedBranches.push(newBranch);
      }
      currentCMS.branches = updatedBranches;
    }

    // 2. Demand
    if (latest.editingDemand && !isAllFieldsBlank(latest.editingDemand, "demand")) {
      const vacancies = [...(currentCMS.vacancies || [])];
      const subJobs = latest.editingDemand.subJobs || [];
      let calculatedPositionsMale = Number(latest.editingDemand.positionsMale) || 0;
      let calculatedPositionsFemale = Number(latest.editingDemand.positionsFemale) || 0;
      let calculatedSalary = latest.editingDemand.salary || "Negotiable/Based on experience";

      if (subJobs.length > 0) {
        calculatedPositionsMale = subJobs.reduce((sum: number, sj: any) => sum + (Number(sj.positionsMale) || 0), 0);
        calculatedPositionsFemale = subJobs.reduce((sum: number, sj: any) => sum + (Number(sj.positionsFemale) || 0), 0);
        const salaries = Array.from(new Set(subJobs.map((sj: any) => sj.salary.trim()).filter(Boolean)));
        if (salaries.length === 1) {
          calculatedSalary = salaries[0] as string;
        } else if (salaries.length > 1) {
          calculatedSalary = salaries.join(" / ");
        }
      }

      const updatedDemand = {
        ...latest.editingDemand,
        positionsMale: calculatedPositionsMale,
        positionsFemale: calculatedPositionsFemale,
        salary: calculatedSalary,
        subJobs,
        ageMin: latest.editingDemand.ageMin !== undefined && (latest.editingDemand.ageMin as any) !== "" ? Number(latest.editingDemand.ageMin) : undefined,
        ageMax: latest.editingDemand.ageMax !== undefined && (latest.editingDemand.ageMax as any) !== "" ? Number(latest.editingDemand.ageMax) : undefined,
      };

      if (latest.editingDemand.id) {
        const idx = vacancies.findIndex((v: any) => v.id === latest.editingDemand.id);
        if (idx !== -1) {
          vacancies[idx] = { ...vacancies[idx], ...updatedDemand };
        }
      } else {
        const newDemand = {
          id: `vac-${Date.now()}`,
          title: updatedDemand.title || "",
          companyName: updatedDemand.companyName || "",
          location: updatedDemand.location || "GCC",
          positionsMale: updatedDemand.positionsMale,
          positionsFemale: updatedDemand.positionsFemale,
          salary: updatedDemand.salary,
          foodAllowance: updatedDemand.foodAllowance || "Provided",
          duration: updatedDemand.duration || "2 Years",
          workingHours: updatedDemand.workingHours || "8 hours/day",
          workingDays: Number(updatedDemand.workingDays) || 6,
          recruitmentQuotaCode: updatedDemand.recruitmentQuotaCode || "",
          active: updatedDemand.active !== false,
          requiredDocuments: updatedDemand.requiredDocuments || ["Passport", "Bio Profile"],
          demandLetterUrl: updatedDemand.demandLetterUrl || "",
          termsAndConditions: updatedDemand.termsAndConditions || "",
          subJobs: updatedDemand.subJobs,
          ageMin: updatedDemand.ageMin,
          ageMax: updatedDemand.ageMax
        };
        vacancies.unshift(newDemand);
      }
      currentCMS.vacancies = vacancies;
    }

    // 3. Notice
    if (latest.editingNotice && !isAllFieldsBlank(latest.editingNotice, "notice")) {
      const notices = [...(currentCMS.notices || [])];
      if (latest.editingNotice.id) {
        const idx = notices.findIndex((n: any) => n.id === latest.editingNotice.id);
        if (idx !== -1) {
          notices[idx] = { ...notices[idx], ...latest.editingNotice };
        }
      } else {
        const newNotice = {
          id: `n-${Date.now()}`,
          title: latest.editingNotice.title || "",
          description: latest.editingNotice.description || "",
          tag: latest.editingNotice.tag || "Compliance",
          color: latest.editingNotice.color || "text-cyan-500 bg-cyan-500/10 border-cyan-500/20",
          date: latest.editingNotice.date || new Date().toISOString().split("T")[0],
          imageUrl: latest.editingNotice.imageUrl || undefined
        };
        notices.unshift(newNotice);
      }
      currentCMS.notices = notices;
    }

    // 4. Partner
    if (latest.editingPartner && !isAllFieldsBlank(latest.editingPartner, "partner")) {
      const clients = [...(currentCMS.clients || [])];
      if (latest.editingPartner.id) {
        const idx = clients.findIndex((c: any) => c.id === latest.editingPartner.id);
        if (idx !== -1) {
          clients[idx] = { ...clients[idx], ...latest.editingPartner };
        }
      } else {
        const newPartner = {
          id: `c-logo-${Date.now()}`,
          name: latest.editingPartner.name || "",
          industry: latest.editingPartner.industry || "",
          logoUrl: latest.editingPartner.logoUrl || "",
          website: latest.editingPartner.website || "",
          description: latest.editingPartner.description || ""
        };
        clients.push(newPartner);
      }
      currentCMS.clients = clients;
    }

    // 5. Member
    if (latest.editingMember && !isAllFieldsBlank(latest.editingMember, "member")) {
      const teamMembers = [...(currentCMS.teamMembers || [])];
      if (latest.editingMember.id) {
        const idx = teamMembers.findIndex((m: any) => m.id === latest.editingMember.id);
        if (idx !== -1) {
          teamMembers[idx] = { ...teamMembers[idx], ...latest.editingMember };
        }
      } else {
        const newMember = {
          id: `m-${Date.now()}`,
          name: latest.editingMember.name || "",
          role: latest.editingMember.role || "",
          shortDescription: latest.editingMember.shortDescription || "",
          photoUrl: latest.editingMember.photoUrl || "",
          email: latest.editingMember.email || "",
          phone: latest.editingMember.phone || "",
          dob: latest.editingMember.dob || ""
        };
        teamMembers.push(newMember);
      }
      currentCMS.teamMembers = teamMembers;
    }

    // 6. GalleryItem
    if (latest.editingGalleryItem && !isAllFieldsBlank(latest.editingGalleryItem, "galleryItem")) {
      const gallery = [...(currentCMS.gallery || [])];
      let finalItem = { ...latest.editingGalleryItem };
      if (!finalItem.imageUrl && finalItem.youtubeUrl) {
        const ytId = getYouTubeVideoId(finalItem.youtubeUrl);
        if (ytId) {
          finalItem.imageUrl = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
        }
      }
      if (finalItem.id) {
        const idx = gallery.findIndex((g: any) => g.id === finalItem.id);
        if (idx !== -1) {
          gallery[idx] = { ...gallery[idx], ...finalItem };
        }
      } else {
        const newItem = {
          ...finalItem,
          id: `gal-${Date.now()}`,
          order: gallery.length + 1
        };
        gallery.push(newItem);
      }
      currentCMS.gallery = gallery;
    }

    // 7. Specialization
    if (latest.editingSpecialization && !isAllFieldsBlank(latest.editingSpecialization, "specialization")) {
      const categoryGroups = [...(currentCMS.categoryGroups || [])];
      const categories = latest.specializationCategoriesInput
        .split("\n")
        .map((c: string) => c.trim())
        .filter(Boolean);

      const updatedGroup = {
        ...latest.editingSpecialization,
        title: latest.editingSpecialization.title || "Untitled Specialization",
        categories,
        sourcingClassification: latest.editingSpecialization.sourcingClassification
      };

      if (latest.editingSpecialization.id) {
        const idx = categoryGroups.findIndex((cg: any) => cg.id === latest.editingSpecialization.id);
        if (idx !== -1) {
          categoryGroups[idx] = { ...categoryGroups[idx], ...updatedGroup };
        }
      } else {
        const newGroup = {
          id: `cg-${Date.now()}`,
          title: updatedGroup.title || "Untitled Specialization",
          categories: updatedGroup.categories || [],
          sourcingClassification: updatedGroup.sourcingClassification || "",
          hidden: false
        };
        categoryGroups.push(newGroup);
      }
      currentCMS.categoryGroups = categoryGroups;
    }

    // 8. Chairman message
    const isChairmanChanged = 
      latest.chairmanName !== (currentCMS.chairmanMessage?.name || "") ||
      latest.chairmanTitle !== (currentCMS.chairmanMessage?.title || "") ||
      latest.chairmanEmail !== (currentCMS.chairmanMessage?.email || "") ||
      latest.chairmanDob !== (currentCMS.chairmanMessage?.dob || "") ||
      latest.chairmanAvatarUrl !== (currentCMS.chairmanMessage?.avatarUrl || "") ||
      latest.chairmanSalutation !== (currentCMS.chairmanMessage?.salutation || "") ||
      latest.chairmanParagraphs !== (currentCMS.chairmanMessage?.paragraphs?.join("\n\n") || "");

    if (isChairmanChanged) {
      const updatedChairman = {
        ...currentCMS.chairmanMessage,
        name: latest.chairmanName,
        title: latest.chairmanTitle,
        email: latest.chairmanEmail,
        dob: latest.chairmanDob,
        avatarUrl: latest.chairmanAvatarUrl,
        salutation: latest.chairmanSalutation,
        paragraphs: latest.chairmanParagraphs.split("\n").map((p: any) => p.trim()).filter((p: any) => p.length > 0)
      };
      currentCMS.chairmanMessage = updatedChairman;
    }

    // 8.5 Team Photo
    const isTeamPhotoChanged = latest.groupPhotoUrl !== (currentCMS.teamPhotoUrl || "");
    if (isTeamPhotoChanged) {
      currentCMS.teamPhotoUrl = latest.groupPhotoUrl;
    }

    // 9. Company Details
    if (latest.isCompanyDetailsDirty) {
      const updatedContactInfo = {
        ...currentCMS.contactInfo,
        phone: latest.companyPhone.trim(),
        alternatePhone: latest.companyAltPhone.trim(),
        email: latest.companyEmail.trim(),
        alternateEmail: latest.companyAltEmail.trim(),
        address: latest.companyAddress.trim(),
        postalBox: latest.companyPostalBox.trim(),
        website: latest.companyWebsite.trim(),
        facebook: latest.companyFacebook.trim(),
        whatsapp: latest.companyWhatsapp.trim(),
        googleMapLink: latest.companyGoogleMapLink.trim(),
        googleMapEmbed: cleanMapEmbedUrl(latest.companyGoogleMapEmbed),
      };
      currentCMS.contactInfo = updatedContactInfo;
    }

    return currentCMS;
  };

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if ((window as any).__isRestoringBackup || (window as any).__isResettingSystem) {
        console.log("[AUTOSAVE] Skipping beforeunload auto-save due to active restore or reset operation.");
        return;
      }
      if (!(window as any).__isCmsDataFetched || !isStatesInitializedFromCmsRef.current) {
        console.log("[AUTOSAVE] Skipping beforeunload auto-save because CMS data is not fully fetched or states not initialized.");
        return;
      }
      const latest = latestCMSDataRef.current;
      if (!latest) return;

      const hasActiveEdits = 
        (latest.editingBranch && !isAllFieldsBlank(latest.editingBranch, "branch")) || 
        (latest.editingDemand && !isAllFieldsBlank(latest.editingDemand, "demand")) || 
        (latest.editingNotice && !isAllFieldsBlank(latest.editingNotice, "notice")) || 
        (latest.editingPartner && !isAllFieldsBlank(latest.editingPartner, "partner")) || 
        (latest.editingMember && !isAllFieldsBlank(latest.editingMember, "member")) || 
        (latest.editingGalleryItem && !isAllFieldsBlank(latest.editingGalleryItem, "galleryItem")) || 
        (latest.editingSpecialization && !isAllFieldsBlank(latest.editingSpecialization, "specialization"));

      const isChairmanChanged = 
        latest.chairmanName !== (latest.cmsData?.chairmanMessage?.name || "") ||
        latest.chairmanTitle !== (latest.cmsData?.chairmanMessage?.title || "") ||
        latest.chairmanEmail !== (latest.cmsData?.chairmanMessage?.email || "") ||
        latest.chairmanDob !== (latest.cmsData?.chairmanMessage?.dob || "") ||
        latest.chairmanAvatarUrl !== (latest.cmsData?.chairmanMessage?.avatarUrl || "") ||
        latest.chairmanSalutation !== (latest.cmsData?.chairmanMessage?.salutation || "") ||
        latest.chairmanParagraphs !== (latest.cmsData?.chairmanMessage?.paragraphs?.join("\n\n") || "");

      const isTeamPhotoChanged = latest.groupPhotoUrl !== (latest.cmsData?.teamPhotoUrl || "");

      const isCompanyDetailsChanged = latest.isCompanyDetailsDirty;

      if (hasActiveEdits || isChairmanChanged || isTeamPhotoChanged || isCompanyDetailsChanged) {
        const updatedData = getUpdatedCMSDataWithLatestEditing(latest);
        const token = sessionStorage.getItem("asialink_admin_token") || "";
        
        fetch("/api/cms", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(updatedData),
          keepalive: true
        });
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);

      // On component unmount (e.g., clicking on another page of the main app),
      // auto-save any changes made in active editing sessions.
      if ((window as any).__isRestoringBackup || (window as any).__isResettingSystem) {
        console.log("[AUTOSAVE] Skipping unmount auto-save due to active restore or reset operation.");
        return;
      }
      if (!(window as any).__isCmsDataFetched || !isStatesInitializedFromCmsRef.current) {
        console.log("[AUTOSAVE] Skipping unmount auto-save because CMS data is not fully fetched or states not initialized.");
        return;
      }
      const latest = latestCMSDataRef.current;
      if (!latest) return;

      const hasActiveEdits = 
        (latest.editingBranch && !isAllFieldsBlank(latest.editingBranch, "branch")) || 
        (latest.editingDemand && !isAllFieldsBlank(latest.editingDemand, "demand")) || 
        (latest.editingNotice && !isAllFieldsBlank(latest.editingNotice, "notice")) || 
        (latest.editingPartner && !isAllFieldsBlank(latest.editingPartner, "partner")) || 
        (latest.editingMember && !isAllFieldsBlank(latest.editingMember, "member")) || 
        (latest.editingGalleryItem && !isAllFieldsBlank(latest.editingGalleryItem, "galleryItem")) || 
        (latest.editingSpecialization && !isAllFieldsBlank(latest.editingSpecialization, "specialization"));

      const isChairmanChanged = 
        latest.chairmanName !== (latest.cmsData?.chairmanMessage?.name || "") ||
        latest.chairmanTitle !== (latest.cmsData?.chairmanMessage?.title || "") ||
        latest.chairmanEmail !== (latest.cmsData?.chairmanMessage?.email || "") ||
        latest.chairmanDob !== (latest.cmsData?.chairmanMessage?.dob || "") ||
        latest.chairmanAvatarUrl !== (latest.cmsData?.chairmanMessage?.avatarUrl || "") ||
        latest.chairmanSalutation !== (latest.cmsData?.chairmanMessage?.salutation || "") ||
        latest.chairmanParagraphs !== (latest.cmsData?.chairmanMessage?.paragraphs?.join("\n\n") || "");

      const isTeamPhotoChanged = latest.groupPhotoUrl !== (latest.cmsData?.teamPhotoUrl || "");

      const isCompanyDetailsChanged = latest.isCompanyDetailsDirty;

      if (hasActiveEdits || isChairmanChanged || isTeamPhotoChanged || isCompanyDetailsChanged) {
        try {
          const updatedData = getUpdatedCMSDataWithLatestEditing(latest);
          const token = sessionStorage.getItem("asialink_admin_token") || "";
          fetch("/api/cms", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(updatedData),
            keepalive: true
          });
        } catch (err) {
          console.log("[AUTOSAVE] Unmount auto-save failed:", err);
        }
      }
    };
  }, []);

  // Custom confirmation modal state for sandboxed iframes
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: "demand" | "notice" | "partner" | "member" | "application" | "message" | "gallery" | "specialization" | "subscriber";
    id: string;
    title: string;
  } | null>(null);

  // Reset delete password state when deleteConfirm or subscriberToDelete modal changes
  useEffect(() => {
    setDeletePassword("");
    setDeletePasswordError("");
    setIsVerifyingDeletePassword(false);
    setShowDeletePassword(false);
  }, [deleteConfirm, subscriberToDelete]);

  // Notices Filter & Pagination States
  const [noticeSearch, setNoticeSearch] = useState("");
  const [noticeDateFilter, setNoticeDateFilter] = useState("");
  const [noticePage, setNoticePage] = useState(1);
  const noticesPerPage = 5;

  // Gallery Filter & Pagination States
  const [gallerySearch, setGallerySearch] = useState("");
  const [galleryPage, setGalleryPage] = useState(1);
  const galleryPerPage = 10;

  useEffect(() => {
    setGalleryPage(1);
  }, [gallerySearch]);

  // Fetch dynamic root settings config when mounting setting tab
  useEffect(() => {
    if (activeTab === "root-settings" && isAuthenticated) {
      const fetchAdminConfig = async () => {
        setIsFetchingConfig(true);
        try {
          const token = sessionStorage.getItem("asialink_admin_token");
          const res = await fetch("/api/admin/config", {
            headers: {
              "Authorization": `Bearer ${token}`
            }
          });
          const data = await res.json();
          if (data.success && data.config) {
            setRootEmail(data.config.adminEmail || "");
            setLoadedRootEmail(data.config.adminEmail || "");
            setRootPassword(data.config.adminPassword || "");
            setSmtpUser(data.config.smtpUser || "");
            setSmtpPass(data.config.smtpPass || "");
            setSmtpHost(data.config.smtpHost || "smtp.gmail.com");
            setSmtpPort(String(data.config.smtpPort || "465"));
            setSmtpSecure(data.config.smtpSecure !== false);
            if (data.config.securityQuestions && Array.isArray(data.config.securityQuestions)) {
              setSecurityQuestions(data.config.securityQuestions);
            }
            if (data.config.maintenanceMode !== undefined) {
              setMaintenanceMode(!!data.config.maintenanceMode);
            }
            // Firebase setup (Removed)
          } else {
            notifyError(data.error || "Failed to load root configurations.");
          }
        } catch (err: any) {
          notifyError(`Connection failed: ${err.message}`);
        } finally {
          setIsFetchingConfig(false);
        }
      };
      fetchAdminConfig();
    }
  }, [activeTab, isAuthenticated]);

  const handleSaveRootSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rootEmail.trim() || !rootPassword.trim()) {
      notifyError("Admin login email and password cannot be empty.");
      return;
    }

    setIsSavingConfig(true);
    try {
      const token = sessionStorage.getItem("asialink_admin_token");
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          adminEmail: rootEmail.trim(),
          adminPassword: rootPassword.trim(),
          smtpUser: smtpUser.trim(),
          smtpPass: smtpPass,
          smtpHost: smtpHost.trim(),
          smtpPort: parseInt(smtpPort, 10) || 465,
          smtpSecure: smtpSecure,
          securityQuestions: securityQuestions
        })
      });
      const data = await res.json();
      if (data.success) {
        triggerButtonSuccess("root-settings");
        
        const credentialsChanged = 
          rootEmail.trim().toLowerCase() !== loadedRootEmail.trim().toLowerCase() ||
          (rootPassword.trim() !== "••••••••" && rootPassword.trim() !== "");
          
        if (credentialsChanged) {
          notifySuccess("Login credentials updated successfully. Logging out automatically...");
          setTimeout(() => {
            handleLogout();
          }, 1500);
        } else {
          notifySuccess("Root control configurations saved successfully!");
        }
      } else {
        notifyError(data.error || "Failed to save root control settings.");
      }
    } catch (err: any) {
      notifyError(`Failed to connect: ${err.message}`);
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleTriggerAnniversaryTest = async () => {
    setSmtpDiagnosticStatus("sending");
    setSmtpDiagnosticMessage("Initiating company anniversary thank you email broadcast to all active staff members...");
    try {
      const estYear = companyEstablishedDate ? (new Date(companyEstablishedDate).getFullYear() || 1998) : 1998;
      const years = new Date().getFullYear() - estYear;
      const res = await fetch("/api/celebration/anniversary-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ years, force: true })
      });
      const data = await res.json();
      if (data.success) {
        setSmtpDiagnosticStatus("success");
        setSmtpDiagnosticMessage(data.simulated 
          ? `SUCCESS (Simulated): Dispatched simulated anniversary congratulations to all team members! (SMTP credentials not filled on server)` 
          : `SUCCESS: Company anniversary emails successfully sent to all registered team members via SMTP!`
        );
        notifySuccess("Anniversary email broadcast completed!");
      } else {
        setSmtpDiagnosticStatus("error");
        setSmtpDiagnosticMessage(data.error || "SMTP service refused the request or returned an authentication failure.");
        notifyError(data.error || "SMTP anniversary dispatch failed.");
      }
    } catch (err: any) {
      setSmtpDiagnosticStatus("error");
      setSmtpDiagnosticMessage(`Network Error: ${err.message}. Ensure backend is responsive.`);
      notifyError("Connection failed during email test.");
    }
  };

  const handleResetEmailLogs = async () => {
    setIsClearingEmailLogs(true);
    try {
      const res = await fetch("/api/celebration/reset-email-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      const data = await res.json();
      if (data.success) {
        notifySuccess("All sent email anti-spam logs cleared successfully!");
        setSmtpDiagnosticStatus("success");
        setSmtpDiagnosticMessage("Anti-spam logs cleared. Automated triggers can now fire again for the same date/year.");
      } else {
        notifyError(data.error || "Failed to clear email logs.");
      }
    } catch (err: any) {
      notifyError(`Network error: ${err.message}`);
    } finally {
      setIsClearingEmailLogs(false);
    }
  };

  const requestAdminPassword = (title: string, description: string, onVerified: (password: string) => void) => {
    setPromptInputPassword("");
    setPromptError("");
    setPasswordPrompt({
      isOpen: true,
      title,
      description,
      onConfirm: async (password: string) => {
        if (!password.trim()) {
          setPromptError("Password cannot be empty.");
          return;
        }
        try {
          const token = sessionStorage.getItem("asialink_admin_token");
          const res = await fetch("/api/admin/verify-password", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ password })
          });
          const data = await res.json();
          if (data.success) {
            setPasswordPrompt(prev => ({ ...prev, isOpen: false }));
            onVerified(password);
          } else {
            setPromptError(data.error || "Incorrect administrator password.");
          }
        } catch (err: any) {
          setPromptError(`Verification failed: ${err.message}`);
        }
      },
      onCancel: () => {
        setPasswordPrompt(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleDownloadBackup = async () => {
    requestAdminPassword(
      "Export System Backup",
      "Please verify your administrator password to authorize generating and exporting a complete system state backup archive.",
      async (password) => {
        setIsDownloadingBackup(true);
        try {
          const token = sessionStorage.getItem("asialink_admin_token");
          const res = await fetch(`/api/admin/maintenance/backup?password=${encodeURIComponent(password)}`, {
            headers: {
              "Authorization": `Bearer ${token}`,
              "X-Admin-Password": password
            }
          });
          
          if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.error || "Failed to generate backup on server.");
          }

          const blob = await res.blob();
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          
          const dateStr = new Date().toISOString().split("T")[0];
          link.setAttribute("download", `asialink_backup_${dateStr}.zip`);
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.URL.revokeObjectURL(url);
          
          notifySuccess("Backup compressed and downloaded successfully!");
          logActivity("Downloaded compressed system backup package", "maintenance");
        } catch (err: any) {
          notifyError(`Backup execution failed: ${err.message}`);
        } finally {
          setIsDownloadingBackup(false);
        }
      }
    );
  };

  const handleRestoreBackup = async (file: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".zip")) {
      setRestoreStatus("error");
      setRestoreErrorMsg("Only valid .zip backup files are supported for system restoration.");
      notifyError("Only valid .zip backup files are supported for system restoration.");
      setTimeout(() => setRestoreStatus("idle"), 6000);
      return;
    }

    requestAdminPassword(
      "Import System Backup",
      "WARNING: Restoring from a backup package will permanently overwrite all active system parameters, vacancies, applications, and configurations. Please enter your password to authorize this restore.",
      async (password) => {
        setIsRestoring(true);
        (window as any).__isRestoringBackup = true;
        setRestoreStatus("restoring");
        setRestoreErrorMsg("");
        try {
          const reader = new FileReader();
          
          const fileToBase64 = (): Promise<string> => {
            return new Promise((resolve, reject) => {
              reader.onload = () => {
                const result = reader.result as string;
                resolve(result);
              };
              reader.onerror = (err) => reject(err);
              reader.readAsDataURL(file);
            });
          };

          const base64Content = await fileToBase64();
          const token = sessionStorage.getItem("asialink_admin_token");

          const res = await fetch("/api/admin/maintenance/restore", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`,
              "X-Admin-Password": password
            },
            body: JSON.stringify({ base64: base64Content, password })
          });

          const data = await res.json();
          if (res.ok && data.success) {
            setRestoreStatus("success");
            notifySuccess("System state restored successfully! Refreshing admin environment...");
            logActivity("Restored full system state from zip archive", "maintenance");
            setTimeout(() => {
              window.location.reload();
            }, 2500);
          } else {
            (window as any).__isRestoringBackup = false;
            setRestoreStatus("error");
            setRestoreErrorMsg(data.error || "Failed to restore system.");
            notifyError(data.error || "Failed to restore system.");
            setTimeout(() => setRestoreStatus("idle"), 6000);
          }
        } catch (err: any) {
          (window as any).__isRestoringBackup = false;
          setRestoreStatus("error");
          setRestoreErrorMsg(err.message || "An unexpected network or storage error occurred.");
          notifyError(`Restore execution failed: ${err.message}`);
          setTimeout(() => setRestoreStatus("idle"), 6000);
        } finally {
          setIsRestoring(false);
        }
      }
    );
  };

  const handleFactoryReset = async () => {
    if (resetInputPhrase.trim().toUpperCase() !== "RESET") {
      setResetStatus("error");
      setResetErrorMsg("Please enter 'RESET' exactly to verify this destructive action.");
      notifyError("Please enter 'RESET' exactly to verify this destructive action.");
      setTimeout(() => setResetStatus("idle"), 6000);
      return;
    }

    requestAdminPassword(
      "Emergency System Wipe",
      "CRITICAL: This operation permanently decommissions and purges all databases, uploaded resumes, and customized media files. There is NO UNDO. Please enter your administrator password to authorize.",
      async (password) => {
        setIsResetting(true);
        (window as any).__isResettingSystem = true;
        setResetStatus("resetting");
        setResetErrorMsg("");
        try {
          const token = sessionStorage.getItem("asialink_admin_token");

          // Automatically trigger backup zip download before wiping
          try {
            notifySuccess("Generating pre-wipe automatic system backup download...");
            const backupRes = await fetch(`/api/admin/maintenance/backup?password=${encodeURIComponent(password)}`, {
              headers: {
                "Authorization": `Bearer ${token}`,
                "X-Admin-Password": password
              }
            });
            
            if (backupRes.ok) {
              const blob = await backupRes.blob();
              const url = window.URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              const dateStr = new Date().toISOString().split("T")[0];
              link.setAttribute("download", `asialink_pre_wipe_backup_${dateStr}.zip`);
              document.body.appendChild(link);
              link.click();
              link.remove();
              window.URL.revokeObjectURL(url);
              notifySuccess("Pre-wipe emergency backup downloaded successfully!");
            } else {
              console.warn("[RESET ENGINE] Automatic pre-wipe backup failed to generate on server.");
            }
          } catch (backupErr: any) {
            console.error("[RESET ENGINE] Failed to download automatic backup:", backupErr.message);
            notifyError(`Automatic pre-wipe backup failed: ${backupErr.message}. Proceeding with wipe anyway.`);
          }

          const res = await fetch("/api/admin/maintenance/reset", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`,
              "X-Admin-Password": password
            },
            body: JSON.stringify({ password })
          });

          const data = await res.json();
          if (res.ok && data.success) {
            setResetStatus("success");
            notifySuccess("Factory reset complete. Redirecting you to sign-in screen...");
            sessionStorage.removeItem("asialink_admin_token");
            setTimeout(() => {
              window.location.reload();
            }, 2500);
          } else {
            (window as any).__isResettingSystem = false;
            setResetStatus("error");
            setResetErrorMsg(data.error || "Failed to reset system.");
            notifyError(data.error || "Failed to reset system.");
            setTimeout(() => setResetStatus("idle"), 6000);
          }
        } catch (err: any) {
          (window as any).__isResettingSystem = false;
          setResetStatus("error");
          setResetErrorMsg(err.message || "An unexpected network or storage error occurred.");
          notifyError(`Factory reset failed: ${err.message}`);
          setTimeout(() => setResetStatus("idle"), 6000);
        } finally {
          setIsResetting(false);
          setShowResetConfirm(false);
          setResetInputPhrase("");
        }
      }
    );
  };

  const handleToggleMaintenance = async (enabled: boolean) => {
    setIsTogglingMaintenance(true);
    try {
      const token = sessionStorage.getItem("asialink_admin_token");
      const res = await fetch("/api/admin/maintenance/toggle", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ enabled })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMaintenanceMode(!!data.maintenanceMode);
        if (enabled) {
          notifySuccess("Maintenance mode activated. Visitors will now see the maintenance screen.");
          if (typeof logActivity === "function") {
            logActivity("Enabled visitor maintenance mode override", "maintenance");
          }
        } else {
          notifySuccess("Maintenance mode deactivated. Website is fully open to visitors.");
          if (typeof logActivity === "function") {
            logActivity("Disabled visitor maintenance mode override", "maintenance");
          }
        }
      } else {
        notifyError(data.error || "Failed to toggle maintenance mode.");
      }
    } catch (err: any) {
      notifyError(`Failed to connect: ${err.message}`);
    } finally {
      setIsTogglingMaintenance(false);
    }
  };

  // Active countdown timer for brute force cooldown
  useEffect(() => {
    if (lockoutRemaining === null || lockoutRemaining <= 0) return;
    const interval = setInterval(() => {
      setLockoutRemaining((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutRemaining]);

  // Query server and sessionStorage lockout status on component load
  useEffect(() => {
    const checkLockoutStatus = async () => {
      try {
        // First check client-side session cache
        const localLockout = sessionStorage.getItem("asialink_lockout_until");
        if (localLockout) {
          const expiration = parseInt(localLockout, 10);
          if (expiration > Date.now()) {
            const secsLeft = Math.ceil((expiration - Date.now()) / 1000);
            setLockoutRemaining(secsLeft);
          } else {
            sessionStorage.removeItem("asialink_lockout_until");
          }
        }

        // Cross-verify with back-end active lockout registry
        const res = await fetch("/api/admin/status");
        const data = await res.json();
        if (data.forgotPasswordAvailable !== undefined) {
          setForgotPasswordAvailable(data.forgotPasswordAvailable);
        }
        if (data.locked && data.remainingSeconds) {
          setLockoutRemaining(data.remainingSeconds);
          const expiresAt = Date.now() + data.remainingSeconds * 1000;
          sessionStorage.setItem("asialink_lockout_until", expiresAt.toString());
        } else {
          setLockoutRemaining(null);
          sessionStorage.removeItem("asialink_lockout_until");
        }
      } catch (err) {
        console.log("Lockout status check failed:", err);
      }
    };
    checkLockoutStatus();
  }, []);

  // Auto session verification on mounting
  useEffect(() => {
    const existingToken = sessionStorage.getItem("asialink_admin_token");
    if (!existingToken) {
      setIsVerifyingSession(false);
      return;
    }

    const verifySession = async () => {
      try {
        const res = await fetch("/api/admin/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${existingToken}`
          }
        });
        const data = await res.json();
        if (data.success) {
          setIsAuthenticated(true);
        } else {
          sessionStorage.removeItem("asialink_admin_token");
        }
      } catch (err) {
        console.log("Session automatic check failed:", err);
      } finally {
        setIsVerifyingSession(false);
      }
    };
    verifySession();
  }, []);

  // Auto-logout system: Close tab/browser (handled by sessionStorage), Inactivity (30 min), Multi-device login
  useEffect(() => {
    if (!isAuthenticated) return;

    // Reset/update the last activity timestamp
    const updateActivity = () => {
      lastActiveRef.current = Date.now();
    };

    // Listen to user interactions to reset inactivity timer
    const activityEvents = ["mousedown", "mousemove", "keypress", "scroll", "touchstart", "click"];
    activityEvents.forEach(event => {
      window.addEventListener(event, updateActivity, { passive: true });
    });

    // Run active verification and inactivity check periodically
    const checkInterval = setInterval(async () => {
      // 1. Inactivity auto-logout check (30 minutes)
      const idleTime = Date.now() - lastActiveRef.current;
      const thirtyMinutesInMs = 30 * 60 * 1000;
      if (idleTime >= thirtyMinutesInMs) {
        console.log("[AUTO-LOGOUT] Inactivity limit reached. Logging out...");
        clearInterval(checkInterval);
        handleAutoLogout("inactivity");
        return;
      }

      // 2. Concurrency / Session validity check
      const currentToken = sessionStorage.getItem("asialink_admin_token");
      if (!currentToken) {
        clearInterval(checkInterval);
        handleAutoLogout("inactivity");
        return;
      }

      try {
        const res = await fetch("/api/admin/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${currentToken}`
          }
        });
        
        if (res.status === 401) {
          console.log("[AUTO-LOGOUT] Session invalid or hijacked. Logging out...");
          clearInterval(checkInterval);
          handleAutoLogout("concurrency");
          return;
        }

        const data = await res.json();
        if (!data.success) {
          console.log("[AUTO-LOGOUT] Session invalid according to server. Logging out...");
          clearInterval(checkInterval);
          handleAutoLogout("concurrency");
        }
      } catch (err) {
        console.warn("[AUTO-LOGOUT] Concurrency verify check failed to reach server:", err);
      }
    }, 15000); // Check every 15 seconds

    return () => {
      activityEvents.forEach(event => {
        window.removeEventListener(event, updateActivity);
      });
      clearInterval(checkInterval);
    };
  }, [isAuthenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutRemaining !== null && lockoutRemaining > 0) {
      setLoginError("This administrative terminal is currently locked out.");
      return;
    }
    if (!email.trim() || !password) {
      setLoginError("Please fill out both email and password.");
      return;
    }

    setIsLoggingIn(true);
    setLoginError("");

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password })
      });
      const data = await res.json();
      if (res.ok && data.success && data.token) {
        sessionStorage.removeItem("asialink_lockout_until");
        sessionStorage.setItem("asialink_admin_token", data.token);
        setIsAuthenticated(true);
        setLoginError("");
        notifySuccess("Authenticated effectively! Welcome to Asia Link Control Panel.");
        logActivity("Successfully authenticated master administrator credentials", "auth");
      } else {
        if (data.locked && data.remainingSeconds) {
          const expiresAt = Date.now() + data.remainingSeconds * 1000;
          sessionStorage.setItem("asialink_lockout_until", expiresAt.toString());
          setLockoutRemaining(data.remainingSeconds);
        }
        setLoginError(data.error || "Access denied. Invalid administrator email or password.");
      }
    } catch (err: any) {
      setLoginError("Server connection failed!");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleForgotPasswordStart = async () => {
    setRecoveryError("");
    setRecoverySuccess("");
    setRecoveryAnswers(["", "", ""]);
    setRecoveryOtp("");
    setNewRecoveryPassword("");
    setConfirmRecoveryPassword("");
    setSimulatedOtpCode("");
    setForgotPasswordStep("questions");
    setRecoveryLoading(true);

    try {
      const res = await fetch("/api/admin/forgot-password/questions");
      const data = await res.json();
      if (res.ok && data.success) {
        setIsForgotPasswordMode(true);
        if (data.questionsConfigured === false) {
          setForgotPasswordStep("otp");
          setRecoverySuccess(data.message || "A confidential 6-digit OTP code has been dispatched.");
          if (data.simulatedOtpCode) {
            setSimulatedOtpCode(data.simulatedOtpCode);
          }
        } else {
          setRecoveryQuestions(data.questions || []);
          setForgotPasswordStep("questions");
        }
      } else {
        setLoginError(data.error || "Failed to load recovery security questions.");
      }
    } catch (err: any) {
      setLoginError("Server connection failed!");
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleVerifyAnswers = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError("");
    setRecoverySuccess("");
    setRecoveryLoading(true);

    try {
      const res = await fetch("/api/admin/forgot-password/verify-answers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: recoveryAnswers })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setForgotPasswordStep("otp");
        setRecoverySuccess(data.message || "Security questions verified. OTP code generated.");
        if (data.simulatedOtpCode) {
          setSimulatedOtpCode(data.simulatedOtpCode);
        }
      } else {
        setRecoveryError(data.error || "Incorrect answers provided.");
      }
    } catch (err: any) {
      setRecoveryError("Server connection failed!");
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError("");
    setRecoverySuccess("");

    if (newRecoveryPassword !== confirmRecoveryPassword) {
      setRecoveryError("New password and confirmation password do not match.");
      return;
    }

    if (newRecoveryPassword.length < 6) {
      setRecoveryError("Password must be at least 6 characters long.");
      return;
    }

    setRecoveryLoading(true);

    try {
      const res = await fetch("/api/admin/forgot-password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp: recoveryOtp, newPassword: newRecoveryPassword })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        notifySuccess("Password successfully changed! Please log in with your new password.");
        setIsForgotPasswordMode(false);
        // Set inputs to empty
        setEmail("");
        setPassword("");
      } else {
        setRecoveryError(data.error || "Failed to reset password.");
      }
    } catch (err: any) {
      setRecoveryError("Server connection failed!");
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleAutoLogout = (reason: "inactivity" | "concurrency") => {
    sessionStorage.removeItem("asialink_admin_token");
    sessionStorage.removeItem("asialink_admin_active_tab");
    setActiveTab("overview");
    setIsAuthenticated(false);
    setEmail("");
    setPassword("");
    
    if (reason === "inactivity") {
      setLoginError("You have been automatically logged out due to 30 minutes of inactivity.");
      logActivity("Inactivity timeout triggered automatic logout", "auth");
    } else if (reason === "concurrency") {
      setLoginError("You have been logged out because this administrator account logged in from another device or browser.");
      logActivity("Concurrency limit triggered automatic logout", "auth");
    }
  };

  const handleLogout = async () => {
    await handleAutoSave();
    const token = sessionStorage.getItem("asialink_admin_token");
    try {
      if (token) {
        await fetch("/api/admin/logout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          }
        });
      }
    } catch (e) {
      console.warn("Logout request skipped on remote check:", e);
    }
    sessionStorage.removeItem("asialink_admin_token");
    sessionStorage.removeItem("asialink_admin_active_tab");
    setActiveTab("overview");
    setIsAuthenticated(false);
    setEmail("");
    setPassword("");
    notifySuccess("Administrator logged out safely.");
    logActivity("Administrator logged out safely", "auth");
  };

  const notifySuccess = (msg: string) => {
    // Silently proceed, task success messages are disabled per client request
  };

  const notifyError = (msg: string) => {
    setErrorMsg(msg);
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
    }
    errorTimeoutRef.current = setTimeout(() => {
      setErrorMsg("");
    }, 6000);
  };

  // Helper trigger to handle file base64 parse
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  // Highly efficient client-side image compressor keeping good visual quality
  const compressImage = (file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.75): Promise<File> => {
    return new Promise((resolve) => {
      if (!file.type.startsWith("image/")) {
        resolve(file);
        return;
      }
      if (file.type === "image/svg+xml" || file.type === "image/gif") {
        resolve(file);
        return;
      }

      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new window.Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(file);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);

          // For png logo, we keep it as PNG to preserve transparent background, else convert to jpeg for superior compression
          const mimeType = file.type === "image/png" ? "image/png" : "image/jpeg";

          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve(file);
                return;
              }
              const compressedFile = new File([blob], file.name, {
                type: mimeType,
                lastModified: Date.now(),
              });

              if (compressedFile.size < file.size) {
                console.log(`[COMPRESSOR] Compressed ${file.name} from ${(file.size / 1024).toFixed(1)}KB to ${(compressedFile.size / 1024).toFixed(1)}KB`);
                resolve(compressedFile);
              } else {
                resolve(file);
              }
            },
            mimeType,
            quality
          );
        };
        img.onerror = () => resolve(file);
      };
      reader.onerror = () => resolve(file);
    });
  };

  // Upload custom file/image with authorization header
  const handleImageUpload = async (file: File, category: string, callback: (path: string) => void, previousUrl?: string) => {
    // Enforce 1MB file size limit for general images/files (except logo/favicon, corporate PDF, and mobile apps which have no size limit)
    const isApp = category === "apps" || category === "mobile-apps";
    const limit = isApp ? Infinity : 1024 * 1024;
    if (file.size > limit) {
      notifyError(`Upload failed: "${file.name}" exceeds the 1MB file size limit.`);
      return;
    }
    try {
      // Only delete the previousUrl if it was uploaded in the current session (i.e. is in tempFiles)
      const isTempFile = previousUrl && tempFiles.includes(previousUrl);
      const urlToDelete = isTempFile ? previousUrl : undefined;

      // Upload original file directly without compression to maintain exact quality
      const base64 = await fileToBase64(file);
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch("/api/upload-image", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ base64, filename: file.name, category, previousUrl: urlToDelete })
      });
      const data = await res.json();
      if (data.success && data.path) {
        callback(data.path);
        setTempFiles(prev => {
          const filtered = isTempFile ? prev.filter(p => p !== previousUrl) : prev;
          return [...filtered, data.path];
        });
        notifySuccess(`File uploaded successfully to: ${data.path}`);
      } else {
        notifyError(data.error || "Image storage failed");
      }
    } catch (e: any) {
      notifyError(`Upload error: ${e.message}`);
    }
  };

  // Helper to extract all referenced URLs in an object recursively
  const getAllReferencedUrls = (obj: any, urls = new Set<string>()): Set<string> => {
    if (!obj) return urls;
    if (typeof obj === "string") {
      if (obj.startsWith("/uploads/") || obj.startsWith("/src/images/") || obj.startsWith("/favicon.png") || obj.startsWith("/Asia Link Services Company Profile.pdf")) {
        urls.add(obj);
      }
    } else if (Array.isArray(obj)) {
      for (const item of obj) {
        getAllReferencedUrls(item, urls);
      }
    } else if (typeof obj === "object") {
      for (const key of Object.keys(obj)) {
        getAllReferencedUrls(obj[key], urls);
      }
    }
    return urls;
  };

  // Helper to keep only the final saved URL(s) and delete any other files uploaded in this session
  const cleanupUnusedTempFiles = (savedUrl?: string) => {
    if (!tempFiles || tempFiles.length === 0) return;
    
    // Get all referenced URLs in the current CMS data to ensure we don't delete active files
    const referencedUrls = getAllReferencedUrls(cmsData);
    if (savedUrl) {
      referencedUrls.add(savedUrl);
    }
    // Also add current state variables for safety
    if (groupPhotoUrl) referencedUrls.add(groupPhotoUrl);
    if (chairmanAvatarUrl) referencedUrls.add(chairmanAvatarUrl);
    
    const toDelete = tempFiles.filter(url => url !== savedUrl && !referencedUrls.has(url));
    if (toDelete.length > 0) {
      discardTempFiles(toDelete);
    }
    setTempFiles([]);
  };

  // Upload dynamic Company Profile PDF on the server with authorization header
  const handlePdfUpload = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setPdfUploadStatus("error");
      setPdfUploadErrorMsg("Please upload a valid PDF file only.");
      notifyError("Please upload a valid PDF file only.");
      return;
    }
    setPdfUploading(true);
    setPdfUploadStatus("uploading");
    setPdfUploadErrorMsg("");
    try {
      const base64 = await fileToBase64(file);
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch("/api/upload-pdf", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ base64 })
      });
      const data = await res.json();
      if (data.success) {
        setPdfUploadStatus("success");
        await onSaveCMS({ ...cmsData, profilePdfUploaded: true });
        notifySuccess("Company Profile PDF updated on disk successfully. Old file deleted.");
        // Re-enable/reset status back to idle after 5 seconds to allow the user to see the success state
        setTimeout(() => {
          setPdfUploadStatus("idle");
        }, 5000);
      } else {
        setPdfUploadStatus("error");
        setPdfUploadErrorMsg(data.error || "PDF overwrite failed");
        notifyError(data.error || "PDF overwrite failed");
      }
    } catch (e: any) {
      setPdfUploadStatus("error");
      setPdfUploadErrorMsg(e.message || "An unexpected network or storage error occurred.");
      notifyError(`PDF sync error: ${e.message}`);
    } finally {
      setPdfUploading(false);
    }
  };

  // Trigger confirmation popup before deleting dynamic Company Profile PDF from the server
  const handlePdfDelete = () => {
    setShowPdfDeleteConfirm(true);
  };

  // Perform the actual deletion of the Company Profile PDF
  const confirmPdfDelete = async () => {
    setShowPdfDeleteConfirm(false);
    setPdfDeleting(true);
    setPdfUploadErrorMsg("");
    try {
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch("/api/delete-file", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ fileUrl: "/Asia Link Services Company Profile.pdf" })
      });
      const data = await res.json();
      if (data.success) {
        setPdfUploadStatus("idle");
        await onSaveCMS({ ...cmsData, profilePdfUploaded: false });
        notifySuccess("Company Profile PDF permanently deleted from the system.");
      } else {
        setPdfUploadStatus("error");
        setPdfUploadErrorMsg(data.error || "Failed to delete PDF file.");
        notifyError(data.error || "Failed to delete PDF file.");
      }
    } catch (e: any) {
      setPdfUploadStatus("error");
      setPdfUploadErrorMsg(e.message || "An unexpected network error occurred.");
      notifyError(`Failed to delete PDF: ${e.message}`);
    } finally {
      setPdfDeleting(false);
    }
  };

  // Upload custom Hero Background Image on the server with authorization header
  const handleHeroBgUpload = async (file: File) => {
    // Enforce 1MB file size limit for hero background images
    if (file.size > 1024 * 1024) {
      notifyError(`Upload failed: "${file.name}" exceeds the 1MB file size limit.`);
      return;
    }
    try {
      // Upload original hero background directly without compression to maintain exact quality
      const base64 = await fileToBase64(file);
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch("/api/upload-herobg", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ base64, filename: file.name })
      });
      const data = await res.json();
      if (data.success && data.path) {
        setHeroBgUrl(data.path);
        // Save directly to Firestore/CMS data
        await onSaveCMS({
          ...cmsData,
          heroBgUrl: data.path
        });
        notifySuccess("Hero background image updated and saved successfully!");
      } else {
        notifyError(data.error || "Hero BG upload failed");
      }
    } catch (e: any) {
      notifyError(`Hero BG sync error: ${e.message}`);
    }
  };

  // Upload company logo on the server (MUST be PNG) and delete previous logo file
  const handleLogoUpload = async (file: File) => {
    if (file.type !== "image/png" && !file.name.toLowerCase().endsWith(".png")) {
      notifyError("Only PNG files (.png) are permitted for the company logo.");
      return;
    }
    try {
      // Resize/compress logo to max 500x500 to keep logo files extremely compact
      const compressedFile = await compressImage(file, 500, 500, 0.8);
      const base64 = await fileToBase64(compressedFile);
      const token = sessionStorage.getItem("asialink_admin_token") || "";
      const res = await fetch("/api/upload-logo", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ 
          base64, 
          filename: file.name,
          previousPath: companyLogoUrl 
        })
      });
      const data = await res.json();
      if (data.success && data.path) {
        setCompanyLogoUrl(data.path);
        // Save directly to Firestore/CMS data
        await onSaveCMS({
          ...cmsData,
          logoUrl: data.path
        });
        notifySuccess("Company logo updated and saved successfully!");
      } else {
        notifyError(data.error || "Company logo upload failed");
      }
    } catch (e: any) {
      notifyError(`Company logo upload error: ${e.message}`);
    }
  };

  // --- DEMANDS ACTIONS ---

  const saveDemand = async () => {
    if (!editingDemand?.title || !editingDemand?.companyName) {
      notifyError("Title and Company Name are required fields.");
      return;
    }
    setIsSaving(true);
    try {
      const vacancies = [...(cmsData.vacancies || [])];

      // Auto-calculate positions & salary from sub-jobs if sub-jobs exist
      const subJobs = editingDemand.subJobs || [];
      let calculatedPositionsMale = Number(editingDemand.positionsMale) || 0;
      let calculatedPositionsFemale = Number(editingDemand.positionsFemale) || 0;
      let calculatedSalary = editingDemand.salary || "Negotiable/Based on experience";

      if (subJobs.length > 0) {
        calculatedPositionsMale = subJobs.reduce((sum, sj) => sum + (Number(sj.positionsMale) || 0), 0);
        calculatedPositionsFemale = subJobs.reduce((sum, sj) => sum + (Number(sj.positionsFemale) || 0), 0);
        
        // Extract unique salaries
        const salaries = Array.from(new Set(subJobs.map(sj => sj.salary.trim()).filter(Boolean)));
        if (salaries.length === 1) {
          calculatedSalary = salaries[0];
        } else if (salaries.length > 1) {
          calculatedSalary = salaries.join(" / ");
        }
      }

      const updatedDemand = {
        ...editingDemand,
        positionsMale: calculatedPositionsMale,
        positionsFemale: calculatedPositionsFemale,
        salary: calculatedSalary,
        subJobs,
        ageMin: editingDemand.ageMin !== undefined && (editingDemand.ageMin as any) !== "" ? Number(editingDemand.ageMin) : undefined,
        ageMax: editingDemand.ageMax !== undefined && (editingDemand.ageMax as any) !== "" ? Number(editingDemand.ageMax) : undefined,
      };

      if (editingDemand.id) {
        // Edit Operation
        const idx = vacancies.findIndex(v => v.id === editingDemand.id);
        if (idx !== -1) {
          vacancies[idx] = { ...vacancies[idx], ...updatedDemand } as Vacancy;
        }
      } else {
        // Create Operation
        const newDemand: Vacancy = {
          id: `vac-${Date.now()}`,
          title: updatedDemand.title || "",
          companyName: updatedDemand.companyName || "",
          location: updatedDemand.location || "GCC",
          positionsMale: updatedDemand.positionsMale,
          positionsFemale: updatedDemand.positionsFemale,
          salary: updatedDemand.salary,
          foodAllowance: updatedDemand.foodAllowance || "Provided",
          duration: updatedDemand.duration || "2 Years",
          workingHours: updatedDemand.workingHours || "8 hours/day",
          workingDays: Number(updatedDemand.workingDays) || 6,
          recruitmentQuotaCode: updatedDemand.recruitmentQuotaCode || "",
          active: updatedDemand.active !== false,
          requiredDocuments: updatedDemand.requiredDocuments || ["Passport", "Bio Profile"],
          demandLetterUrl: updatedDemand.demandLetterUrl || "",
          termsAndConditions: updatedDemand.termsAndConditions || "",
          subJobs: updatedDemand.subJobs,
          ageMin: updatedDemand.ageMin,
          ageMax: updatedDemand.ageMax
        };
        vacancies.unshift(newDemand);
      }

      cleanupUnusedTempFiles(editingDemand?.demandLetterUrl);
      await onSaveCMS({ ...cmsData, vacancies });
      triggerButtonSuccess("demands");
      notifySuccess("Demand Vacancy updated successfully.");
      logActivity(`Created/updated vacancy deployment listing: ${updatedDemand.title}`, "vacancy");
      setTimeout(() => {
        setEditingDemand(null);
      }, 1500);
    } catch (e: any) {
      notifyError(`Failed to save: ${e.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteDemand = async (id: string) => {
    try {
      const demandToDelete = (cmsData.vacancies || []).find(v => v.id === id);
      if (demandToDelete && demandToDelete.demandLetterUrl) {
        discardTempFiles([demandToDelete.demandLetterUrl]);
      }
      const vacancies = (cmsData.vacancies || []).filter(v => v.id !== id);
      await onSaveCMS({ ...cmsData, vacancies });
      notifySuccess("Demand vacancy deleted.");
      logActivity(`Removed vacancy deployment listing (ID: ${id})`, "vacancy");
    } catch (e: any) {
      notifyError(`Delete failed: ${e.message}`);
    }
  };

  // --- NOTICES ACTIONS ---

  const saveNotice = async () => {
    if (!editingNotice?.title || !editingNotice?.description) {
      notifyError("Notice title and description are strictly required.");
      return;
    }
    setIsSaving(true);
    try {
      const notices = [...(cmsData.notices || [])];
      if (editingNotice.id) {
        const idx = notices.findIndex(n => n.id === editingNotice.id);
        if (idx !== -1) {
          notices[idx] = { ...notices[idx], ...editingNotice } as Notice;
        }
      } else {
        const newNotice: Notice = {
          id: `n-${Date.now()}`,
          title: editingNotice.title || "",
          description: editingNotice.description || "",
          tag: editingNotice.tag || "Compliance",
          color: editingNotice.color || "text-cyan-500 bg-cyan-500/10 border-cyan-500/20",
          date: editingNotice.date || new Date().toISOString().split("T")[0],
          imageUrl: editingNotice.imageUrl || undefined
        };
        notices.unshift(newNotice);
      }

      cleanupUnusedTempFiles(editingNotice?.imageUrl);
      await onSaveCMS({ ...cmsData, notices });
      triggerButtonSuccess("notices");
      notifySuccess("Notice posted successfully.");
      setTimeout(() => {
        setEditingNotice(null);
      }, 1500);
    } catch (e: any) {
      notifyError(`Failed to save notice: ${e.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteNotice = async (id: string) => {
    try {
      const noticeToDelete = (cmsData.notices || []).find(n => n.id === id);
      if (noticeToDelete && noticeToDelete.imageUrl) {
        discardTempFiles([noticeToDelete.imageUrl]);
      }
      const notices = (cmsData.notices || []).filter(n => n.id !== id);
      await onSaveCMS({ ...cmsData, notices });
      notifySuccess("Notice deleted successfully.");
    } catch (e: any) {
      notifyError(e.message);
    }
  };

  // --- PARTNERS ACTIONS ---

  const savePartner = async () => {
    if (!editingPartner?.name) {
      notifyError("Partner brand name is required.");
      return;
    }
    setIsSaving(true);
    try {
      const clients = [...(cmsData.clients || [])];
      if (editingPartner.id) {
        const idx = clients.findIndex(c => c.id === editingPartner.id);
        if (idx !== -1) {
          clients[idx] = { ...clients[idx], ...editingPartner } as ClientLogo;
        }
      } else {
        const newPartner: ClientLogo = {
          id: `c-logo-${Date.now()}`,
          name: editingPartner.name || "",
          industry: editingPartner.industry || "",
          logoUrl: editingPartner.logoUrl || "",
          website: editingPartner.website || "",
          description: editingPartner.description || ""
        };
        clients.push(newPartner);
      }

      cleanupUnusedTempFiles(editingPartner?.logoUrl);
      await onSaveCMS({ ...cmsData, clients });
      triggerButtonSuccess("partners");
      notifySuccess("Affiliate partner updated successfully.");
      setTimeout(() => {
        setEditingPartner(null);
      }, 1500);
    } catch (e: any) {
      notifyError(e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const deletePartner = async (id: string) => {
    try {
      const partnerToDelete = (cmsData.clients || []).find(c => c.id === id);
      if (partnerToDelete && partnerToDelete.logoUrl) {
        discardTempFiles([partnerToDelete.logoUrl]);
      }
      const clients = (cmsData.clients || []).filter(c => c.id !== id);
      await onSaveCMS({ ...cmsData, clients });
      notifySuccess("Partner removed.");
    } catch (e: any) {
      notifyError(e.message);
    }
  };

  // --- SPECIALIZATIONS ACTIONS ---

  const saveSpecialization = async () => {
    if (!editingSpecialization?.title) {
      notifyError("Specialization title is required.");
      return;
    }
    setIsSaving(true);
    try {
      const categoryGroups = [...(cmsData.categoryGroups || [])];
      
      const categories = specializationCategoriesInput
        .split("\n")
        .map(c => c.trim())
        .filter(Boolean);

      const updatedGroup = {
        ...editingSpecialization,
        title: editingSpecialization.title,
        categories,
        sourcingClassification: editingSpecialization.sourcingClassification
      };

      if (editingSpecialization.id) {
        // Edit Operation
        const idx = categoryGroups.findIndex(cg => cg.id === editingSpecialization.id);
        if (idx !== -1) {
          categoryGroups[idx] = { ...categoryGroups[idx], ...updatedGroup } as RecruitedCategoryGroup;
        }
      } else {
        // Create Operation
        const newGroup: RecruitedCategoryGroup = {
          id: `cg-${Date.now()}`,
          title: updatedGroup.title || "",
          categories: updatedGroup.categories || [],
          sourcingClassification: updatedGroup.sourcingClassification || "",
          hidden: false
        };
        categoryGroups.push(newGroup);
      }

      await onSaveCMS({ ...cmsData, categoryGroups });
      triggerButtonSuccess("specializations");
      notifySuccess("Occupational Specialization updated successfully.");
      logActivity(`Created/updated occupational specialization: ${updatedGroup.title}`, "database");
      setTimeout(() => {
        setEditingSpecialization(null);
        setSpecializationCategoriesInput("");
      }, 1500);
    } catch (e: any) {
      notifyError(`Failed to save specialization: ${e.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteSpecialization = async (id: string) => {
    try {
      const categoryGroups = (cmsData.categoryGroups || []).filter(cg => cg.id !== id);
      await onSaveCMS({ ...cmsData, categoryGroups });
      notifySuccess("Occupational Specialization deleted.");
      logActivity(`Removed occupational specialization (ID: ${id})`, "database");
    } catch (e: any) {
      notifyError(`Delete failed: ${e.message}`);
    }
  };

  const toggleSpecializationVisibility = async (id: string) => {
    try {
      const categoryGroups = (cmsData.categoryGroups || []).map(cg => {
        if (cg.id === id) {
          return { ...cg, hidden: !cg.hidden };
        }
        return cg;
      });
      await onSaveCMS({ ...cmsData, categoryGroups });
      const found = categoryGroups.find(cg => cg.id === id);
      if (found?.hidden) {
        notifySuccess("Specialization hidden from main website.");
        logActivity(`Hidden occupational specialization (ID: ${id})`, "database");
      } else {
        notifySuccess("Specialization is now visible.");
        logActivity(`Unhidden occupational specialization (ID: ${id})`, "database");
      }
    } catch (e: any) {
      notifyError(`Visibility toggle failed: ${e.message}`);
    }
  };

  // --- MEMBERS ACTIONS ---

  const saveMember = async () => {
    if (!editingMember?.name || !editingMember?.role) {
      notifyError("Member name and role are required.");
      return;
    }
    setIsSaving(true);
    try {
      const teamMembers = [...(cmsData.teamMembers || [])];
      if (editingMember.id) {
        const idx = teamMembers.findIndex(m => m.id === editingMember.id);
        if (idx !== -1) {
          teamMembers[idx] = { ...teamMembers[idx], ...editingMember } as TeamMember;
        }
      } else {
        const newMember: TeamMember = {
          id: `m-${Date.now()}`,
          name: editingMember.name || "",
          role: editingMember.role || "",
          shortDescription: editingMember.shortDescription || "",
          photoUrl: editingMember.photoUrl || "",
          email: editingMember.email || "",
          phone: editingMember.phone || "",
          dob: editingMember.dob || ""
        };
        teamMembers.push(newMember);
      }

      cleanupUnusedTempFiles(editingMember?.photoUrl);
      await onSaveCMS({ ...cmsData, teamMembers });
      triggerButtonSuccess("team");
      notifySuccess("Team Member updated successfully.");
      setTimeout(() => {
        setEditingMember(null);
      }, 1500);
    } catch (e: any) {
      notifyError(e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteMember = async (id: string) => {
    try {
      const memberToDelete = (cmsData.teamMembers || []).find(m => m.id === id);
      if (memberToDelete && memberToDelete.photoUrl) {
        discardTempFiles([memberToDelete.photoUrl]);
      }
      const teamMembers = (cmsData.teamMembers || []).filter(m => m.id !== id);
      await onSaveCMS({ ...cmsData, teamMembers });
      notifySuccess("Team member retired successfully.");
    } catch (e: any) {
      notifyError(e.message);
    }
  };

  // Sync CMS gallery to localGallery
  useEffect(() => {
    if (cmsData?.gallery) {
      setLocalGallery(cmsData.gallery);
    } else {
      setLocalGallery([]);
    }
  }, [cmsData?.gallery]);

  const getYouTubeId = (url?: string): string | null => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const saveGalleryItem = async (item: Partial<GalleryItem>) => {
    try {
      setIsSaving(true);
      const gallery = [...(cmsData.gallery || [])];
      
      // Auto-fallback to YouTube thumbnail if no image uploaded
      let finalItem = { ...item };
      if (!finalItem.imageUrl && finalItem.youtubeUrl) {
        const ytId = getYouTubeId(finalItem.youtubeUrl);
        if (ytId) {
          finalItem.imageUrl = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
        }
      }

      if (finalItem.id) {
        // Edit existing
        const idx = gallery.findIndex(g => g.id === finalItem.id);
        if (idx !== -1) {
          gallery[idx] = { ...gallery[idx], ...finalItem } as GalleryItem;
        }
        notifySuccess("Gallery item updated successfully.");
      } else {
        // Add new
        const newItem: GalleryItem = {
          ...finalItem,
          id: `gal-${Date.now()}`,
          order: gallery.length + 1
        } as GalleryItem;
        gallery.push(newItem);
        notifySuccess("Gallery item added successfully.");
      }
      cleanupUnusedTempFiles(finalItem?.imageUrl);
      await onSaveCMS({ ...cmsData, gallery });
      triggerButtonSuccess("gallery");
      setTimeout(() => {
        setEditingGalleryItem(null);
      }, 1500);
    } catch (e: any) {
      notifyError(e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteGalleryItem = async (id: string) => {
    try {
      const itemToDelete = (cmsData.gallery || []).find(g => g.id === id);
      if (itemToDelete && itemToDelete.imageUrl) {
        discardTempFiles([itemToDelete.imageUrl]);
      }
      const gallery = (cmsData.gallery || []).filter(g => g.id !== id);
      await onSaveCMS({ ...cmsData, gallery });
      notifySuccess("Gallery item removed successfully.");
    } catch (e: any) {
      notifyError(e.message);
    }
  };

  // --- RENDER LOGIN GATES ---
  if (isVerifyingSession) {
    return (
      <div className="admin-panel-container max-w-md mx-auto p-12 text-center space-y-4 mt-20">
        <div className="w-10 h-10 border-4 border-t-[#e31e24] border-slate-200 rounded-full animate-spin mx-auto"></div>
        <p className={`text-xs font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
          Securing administrative session lock...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    const isLocked = lockoutRemaining !== null && lockoutRemaining > 0;

    const formatTime = (totalSecs: number) => {
      const h = Math.floor(totalSecs / 3600);
      const m = Math.floor((totalSecs % 3600) / 60);
      const s = totalSecs % 60;
      return [
        h > 0 ? String(h).padStart(2, "0") : null,
        String(m).padStart(2, "0"),
        String(s).padStart(2, "0")
      ].filter(Boolean).join(":");
    };

    return (
      <div className="w-full h-full min-h-screen overflow-y-auto p-4 flex items-center justify-center">
        <div className={`admin-panel-container w-full max-w-md p-6 sm:p-8 rounded-[1.5rem] sm:rounded-[2rem] border my-auto space-y-6 animate-fadeIn ${
          isDark ? "bg-slate-950 border-slate-900" : "bg-white border-slate-200 shadow-xl"
        }`}>
        <div className="text-center space-y-2 relative">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className={`absolute -top-2 -right-2 p-2 rounded-xl border cursor-pointer transition-all ${
                isDark 
                  ? "border-slate-800 text-amber-400 bg-slate-900/50 hover:bg-slate-900" 
                  : "border-slate-200 text-slate-600 bg-slate-50 hover:bg-slate-100 shadow-xs"
              }`}
              title="Toggle Theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}
          <div className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
            isLocked
              ? "bg-[#e31e24]/20 text-[#e31e24] animate-bounce"
              : isDark 
                ? "bg-[#e31e24]/10 text-[#e31e24]" 
                : "bg-red-50 text-[#e31e24]"
          }`}>
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className={`text-lg font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
              {isForgotPasswordMode 
                ? (forgotPasswordStep === "questions" ? "Security Verification" : "Create New Password")
                : isLocked 
                  ? "Terminal Lockdown Active" 
                  : "Asia Link Control Hub Sign-In"}
            </h3>
            <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>
              {isForgotPasswordMode
                ? (forgotPasswordStep === "questions" ? "Please answer the three security questions to send an OTP." : "Enter the 6-digit OTP sent to your admin email.")
                : isLocked 
                  ? "Brute force prevention active. Access has been temporarily suspended."
                  : "Authorized administrative personnel only."
              }
            </p>
          </div>
        </div>

        {isForgotPasswordMode && forgotPasswordAvailable ? (
          // FORGOT PASSWORD FLOW
          forgotPasswordStep === "questions" ? (
            <form onSubmit={handleVerifyAnswers} className="space-y-4">
              {recoveryQuestions.length === 0 ? (
                <p className="text-xs text-center text-slate-400 py-4 font-mono animate-pulse">
                  Loading recovery credentials...
                </p>
              ) : (
                <div className="space-y-4">
                  {recoveryQuestions.map((q, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <label className={`text-[11px] font-extrabold uppercase tracking-wider block ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                        {q}
                      </label>
                      <input
                        type="text"
                        required
                        value={recoveryAnswers[idx] || ""}
                        onChange={(e) => {
                          const updated = [...recoveryAnswers];
                          updated[idx] = e.target.value;
                          setRecoveryAnswers(updated);
                        }}
                        placeholder="Your answer (case-insensitive)"
                        className={`w-full px-4 py-2.5 rounded-xl border text-xs outline-none focus:ring-1 transition-all ${
                          isDark 
                            ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus:border-red-500 focus:ring-red-500/20" 
                            : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#e31e24] focus:ring-red-500/10"
                        }`}
                      />
                    </div>
                  ))}
                </div>
              )}

              {recoveryError && (
                <div className="flex items-start gap-2 text-[11px] text-red-500 font-bold p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{recoveryError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={recoveryLoading}
                  onClick={() => setIsForgotPasswordMode(false)}
                  className={`py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    isDark 
                      ? "border-slate-800 text-slate-400 hover:bg-slate-900 disabled:opacity-50" 
                      : "border-slate-200 text-slate-600 bg-slate-50 hover:bg-slate-100 disabled:opacity-50"
                  }`}
                >
                  Back to Sign-in
                </button>
                <button
                  type="submit"
                  disabled={recoveryLoading}
                  className={`py-2.5 rounded-xl text-xs font-bold text-white transition-all bg-[#e31e24] hover:bg-red-600 cursor-pointer shadow-md disabled:bg-red-700/50 flex items-center justify-center gap-2`}
                >
                  {recoveryLoading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <span>Submit Answers</span>
                  )}
                </button>
              </div>
            </form>
          ) : (
            // OTP INPUT AND PASSWORD RESET STEP
            <form onSubmit={handleResetPassword} className="space-y-4">
              {recoverySuccess && (
                <div className="text-[11px] text-emerald-500 font-bold p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  {recoverySuccess}
                </div>
              )}

              {simulatedOtpCode && (
                <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 text-xs font-mono text-center space-y-1">
                  <div className="font-bold text-[10px] uppercase tracking-wider">PREVIEW SIMULATION CODE</div>
                  <div className="text-xl font-bold tracking-widest">{simulatedOtpCode}</div>
                  <div className="text-[9.5px] text-amber-500/80 leading-snug">SMTP Gmail credentials aren't set yet; use this simulation OTP to verify!</div>
                </div>
              )}

              {/* OTP code field */}
              <div className="space-y-1.5">
                <label className={`text-[11px] font-extrabold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  6-Digit OTP Code
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={recoveryOtp}
                  onChange={(e) => setRecoveryOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 123456"
                  className={`w-full px-4 py-2.5 rounded-xl border text-xs outline-none focus:ring-1 transition-all text-center tracking-widest font-mono font-bold ${
                    isDark 
                      ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus:border-red-500 focus:ring-red-500/20" 
                      : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#e31e24] focus:ring-red-500/10"
                  }`}
                />
              </div>

              {/* New Password field */}
              <div className="space-y-1.5">
                <label className={`text-[11px] font-extrabold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newRecoveryPassword}
                  onChange={(e) => setNewRecoveryPassword(e.target.value)}
                  placeholder="Enter secure new password"
                  className={`w-full px-4 py-2.5 rounded-xl border text-xs outline-none focus:ring-1 transition-all ${
                    isDark 
                      ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus:border-red-500 focus:ring-red-500/20" 
                      : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#e31e24] focus:ring-red-500/10"
                  }`}
                />
              </div>

              {/* Confirm New Password field */}
              <div className="space-y-1.5">
                <label className={`text-[11px] font-extrabold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmRecoveryPassword}
                  onChange={(e) => setConfirmRecoveryPassword(e.target.value)}
                  placeholder="Confirm secure new password"
                  className={`w-full px-4 py-2.5 rounded-xl border text-xs outline-none focus:ring-1 transition-all ${
                    isDark 
                      ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus:border-red-500 focus:ring-red-500/20" 
                      : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#e31e24] focus:ring-red-500/10"
                  }`}
                />
              </div>

              {recoveryError && (
                <div className="flex items-start gap-2 text-[11px] text-red-500 font-bold p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{recoveryError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={recoveryLoading}
                  onClick={() => setIsForgotPasswordMode(false)}
                  className={`py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    isDark 
                      ? "border-slate-800 text-slate-400 hover:bg-slate-900 disabled:opacity-50" 
                      : "border-slate-200 text-slate-600 bg-slate-50 hover:bg-slate-100 disabled:opacity-50"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={recoveryLoading}
                  className={`py-2.5 rounded-xl text-xs font-bold text-white transition-all bg-[#e31e24] hover:bg-red-600 cursor-pointer shadow-md disabled:bg-red-700/50 flex items-center justify-center gap-2`}
                >
                  {recoveryLoading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                      <span>Updating...</span>
                    </>
                  ) : (
                    <span>Reset Password</span>
                  )}
                </button>
              </div>
            </form>
          )
        ) : isLocked ? (
          <div className={`p-6 rounded-2xl border text-center space-y-4 ${
            isDark ? "bg-red-950/10 border-red-900/50" : "bg-red-50/50 border-red-100"
          }`}>
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-black uppercase tracking-wider text-red-500">
                COOLDOWN COUNTDOWN
              </span>
              <div className="text-3xl font-mono font-black text-red-600 tracking-widest">
                {formatTime(lockoutRemaining!)}
              </div>
            </div>
            <p className={`text-[11.5px] leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
              This administrative portal has been locked for <b>1 hour</b> following 5 consecutive incorrect sign-in requests. Please wait for this secure cooldown to elapse before attempting another sign-in.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onExit}
                className={`w-full py-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isDark 
                    ? "border-slate-800 text-slate-300 hover:bg-slate-900" 
                    : "border-slate-205 text-slate-700 bg-white hover:bg-slate-50 shadow-sm"
                }`}
              >
                Return to Homepage
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Email field */}
            <div className="space-y-1.5">
              <label className={`text-[11px] font-extrabold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. admin@asialink.com"
                  className={`w-full pl-11 pr-4 py-3 rounded-xl border text-xs outline-none focus:ring-1 transition-all ${
                    isDark 
                      ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus:border-red-500 focus:ring-red-500/20" 
                      : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#e31e24] focus:ring-red-500/10"
                  }`}
                />
              </div>
            </div>

            {/* Password field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className={`text-[11px] font-extrabold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Access Password
                </label>
              </div>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter confidential password"
                  className={`w-full pl-11 pr-11 py-3 rounded-xl border text-xs outline-none focus:ring-1 transition-all tracking-wider ${
                    isDark 
                      ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus:border-red-500 focus:ring-red-500/20" 
                      : "bg-slate-50 border-slate-200 text-slate-950 placeholder-slate-400 focus:border-[#e31e24] focus:ring-red-500/10"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="flex items-start gap-2 text-[11px] text-red-500 font-bold p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={isLoggingIn}
                onClick={onExit}
                className={`py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isDark 
                    ? "border-slate-800 text-slate-400 hover:bg-slate-900 disabled:opacity-50" 
                    : "border-slate-200 text-slate-600 bg-slate-50 hover:bg-slate-100 disabled:opacity-50"
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoggingIn}
                className={`py-2.5 rounded-xl text-xs font-bold text-white transition-all bg-[#e31e24] hover:bg-red-600 cursor-pointer shadow-md disabled:bg-red-700/50 flex items-center justify-center gap-2`}
              >
                {isLoggingIn ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                    <span>Verifying...</span>
                  </>
                ) : (
                  <span>Access Center</span>
                )}
              </button>
            </div>

            {forgotPasswordAvailable && (
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={handleForgotPasswordStart}
                  className="text-xs font-bold text-red-500 hover:text-red-600 hover:underline cursor-pointer transition-colors"
                >
                  Forgot Password?
                </button>
              </div>
            )}
          </form>
        )}
        </div>
      </div>
    );
  }

  // Derived filtered & paginated notices
  const filteredNotices = (cmsData.notices || []).filter((notice) => {
    const matchesSearch = !noticeSearch.trim() || 
      notice.title.toLowerCase().includes(noticeSearch.toLowerCase()) ||
      notice.description.toLowerCase().includes(noticeSearch.toLowerCase()) ||
      notice.tag.toLowerCase().includes(noticeSearch.toLowerCase());
      
    const matchesDate = !noticeDateFilter || 
      (notice.date && notice.date.includes(noticeDateFilter));
      
    return matchesSearch && matchesDate;
  });

  const totalNoticePages = Math.ceil(filteredNotices.length / noticesPerPage) || 1;
  const currentNoticePage = Math.min(noticePage, totalNoticePages);
  const startNoticeIndex = (currentNoticePage - 1) * noticesPerPage;
  const paginatedNotices = filteredNotices.slice(startNoticeIndex, startNoticeIndex + noticesPerPage);

  return (
    <div className={`admin-panel-container w-full h-full lg:h-screen min-h-[100dvh] lg:min-h-0 lg:overflow-hidden font-sans flex flex-col ${
      isDark ? "bg-slate-950" : "bg-white"
    }`}>
      
      {errorMsg && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          {/* Backdrop click to close */}
          <div 
            className="absolute inset-0" 
            onClick={() => setErrorMsg("")} 
          />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", duration: 0.4 }}
            className={`relative w-full max-w-md rounded-2xl border p-6 shadow-2xl flex flex-col gap-4 overflow-hidden z-10 ${
              isDark 
                ? "bg-slate-900 border-slate-800 text-slate-100" 
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            {/* Top red warning accent line */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#e31e24]" />
            
            <div className="flex items-start gap-4">
              <div className="p-3 bg-red-500/10 text-[#e31e24] rounded-xl shrink-0">
                <ShieldAlert className="w-6 h-6 animate-pulse" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold tracking-tight mb-1 font-sans">
                  System Notification
                </h3>
                <p className={`text-xs leading-relaxed font-mono whitespace-pre-wrap break-words ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}>
                  {errorMsg}
                </p>
              </div>
              
              <button 
                onClick={() => setErrorMsg("")}
                className={`p-1.5 rounded-lg hover:bg-slate-500/10 transition-colors cursor-pointer ${
                  isDark ? "text-slate-400 hover:text-white" : "text-slate-400 hover:text-slate-800"
                }`}
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setErrorMsg("")}
                className="px-4 py-2 bg-[#e31e24] hover:bg-[#c1151a] text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
              >
                Acknowledge
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {showPdfDeleteConfirm && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          {/* Backdrop click to close */}
          <div 
            className="absolute inset-0" 
            onClick={() => setShowPdfDeleteConfirm(false)} 
          />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", duration: 0.4 }}
            className={`relative w-full max-w-md rounded-2xl border p-6 shadow-2xl flex flex-col gap-4 overflow-hidden z-10 ${
              isDark 
                ? "bg-slate-900 border-slate-800 text-slate-100" 
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            {/* Top red warning accent line */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-rose-600" />
            
            <div className="flex items-start gap-4">
              <div className="p-3 bg-rose-500/10 text-rose-600 rounded-xl shrink-0">
                <Trash2 className="w-6 h-6 animate-bounce" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold tracking-tight mb-1 font-sans text-rose-600">
                  Delete Company Profile PDF
                </h3>
                <p className={`text-xs leading-relaxed font-sans ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}>
                  Are you sure you want to permanently delete the Company Profile PDF from the system? This action is permanent and cannot be undone.
                </p>
              </div>
              
              <button 
                onClick={() => setShowPdfDeleteConfirm(false)}
                className={`p-1.5 rounded-lg hover:bg-slate-500/10 transition-colors cursor-pointer ${
                  isDark ? "text-slate-400 hover:text-white" : "text-slate-400 hover:text-slate-800"
                }`}
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowPdfDeleteConfirm(false)}
                className={`px-4 py-2 border text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  isDark 
                    ? "border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white" 
                    : "border-slate-205 text-slate-600 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmPdfDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* MOBILE DRAWER OVERLAY (3-BAR SIDE MENU) */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-start">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300 animate-fadeIn" 
            onClick={() => setIsMobileMenuOpen(false)}
          />
          
          {/* Sidebar Drawer container - docked on the left with border-r and smooth slideInLeft animation */}
          <div className={`relative flex flex-col w-full max-w-xs h-full p-6 shadow-2xl animate-slideInLeft ${
            isDark ? "bg-slate-950 border-r border-slate-900 text-slate-100" : "bg-white border-r border-slate-200 text-slate-950"
          }`}>
            {/* Header / Brand with Close Button */}
            <div className="flex items-center justify-between pb-6 border-b border-dashed border-slate-300/20">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-gradient-to-br from-[#e31e24]/10 to-red-500/20 rounded-xl">
                  <Settings className="w-4 h-4 text-[#e31e24]" />
                </div>
                <div className="text-left">
                  <h3 className={`text-xs font-black tracking-widest uppercase ${isDark ? "text-slate-100" : "text-slate-900"}`}>
                    Asia Link
                  </h3>
                  <p className={`text-[9px] font-mono leading-none mt-0.5 ${isDark ? "text-slate-500" : "text-[#e31e24]"}`}>
                    CMS CONTROL-HUB
                  </p>
                </div>
              </div>
              
              <button 
                onClick={() => setIsMobileMenuOpen(false)}
                className={`p-2 rounded-xl border cursor-pointer transition-colors ${
                  isDark ? "bg-slate-900 border-slate-800 text-slate-300 hover:text-white" : "bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900"
                }`}
                title="Close Menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile Nav Links */}
            <nav className="flex-1 py-6 space-y-1 overflow-y-auto">
              {[
                { id: "overview", label: "System Overview", icon: LayoutDashboard },
                { id: "demands", label: "Active Demands", icon: FileCheck },
                { id: "messages", label: "Contact Inquiries", icon: Mail },
                { id: "notices", label: "Notice Board", icon: Info },
                { id: "site-setup", label: "Site Setup", icon: Sliders },
                { id: "team", label: "Our Team", icon: Users },
                { id: "gallery", label: "Gallery & Stories", icon: Image },
                { id: "company-details", label: "Company Details", icon: Settings },
                { id: "pdf", label: "Company Profile PDF", icon: FileText },
                { id: "root-settings", label: "Root Controls", icon: Lock },
              ].map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={async () => {
                      await switchTab(tab.id as any);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full px-4 py-3 text-xs font-extrabold flex items-center gap-3 transition-all rounded-xl border relative cursor-pointer text-left ${
                      isActive
                        ? isDark
                          ? "bg-[#e31e24]/10 border-[#e31e24]/20 text-[#e31e24]"
                          : "bg-[#e31e24]/5 border-[#e31e24]/15 text-[#e31e24]"
                        : isDark
                          ? "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                          : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
                    }`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-3 bottom-3 w-1 bg-[#e31e24] rounded-r-md" />
                    )}
                    <TabIcon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Bottom Actions inside Mobile Drawer */}
            <div className="pt-4 border-t border-dashed border-slate-300/20 space-y-2">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleLogout();
                }}
                className={`w-full px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                  isDark 
                    ? "bg-red-950/20 border-red-900/40 text-red-400 hover:bg-[#e31e24]/20 hover:text-red-300" 
                    : "bg-red-50 border-red-100 text-[#e31e24] hover:bg-red-100"
                }`}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
              <button
                onClick={async () => {
                  setIsMobileMenuOpen(false);
                  await handleAutoSave();
                  onExit();
                }}
                className={`w-full px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                  isDark 
                    ? "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850 hover:text-white" 
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Exit Panel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <header className={`sticky top-0 w-full h-16 border-b flex items-center justify-between px-6 shrink-0 z-40 ${
        isDark ? "border-slate-900 bg-slate-950/95 backdrop-blur-md text-slate-100" : "bg-white/95 border-slate-200 text-slate-900 shadow-xs backdrop-blur-md"
      }`}>
        <div className="flex items-center gap-3">
          {/* Mobile Hamburger menu trigger positioned on the LEFT of the brand */}
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className={`lg:hidden p-2 rounded-xl border cursor-pointer transition-all active:scale-95 shrink-0 ${
              isDark 
                ? "bg-slate-900 border-slate-800 text-slate-100 hover:bg-slate-850" 
                : "bg-slate-50 border-slate-205 text-slate-800 hover:bg-slate-100"
            }`}
            title="Open Sidebar Menu"
          >
            <Menu className="w-4 h-4 text-[#e31e24]" />
          </button>

          <div className="p-2 bg-gradient-to-br from-[#e31e24]/10 to-red-500/20 rounded-xl">
            <Settings className="w-4 h-4 text-[#e31e24]" />
          </div>
          <div>
            <h3 className={`text-xs sm:text-sm font-black tracking-widest uppercase ${isDark ? "text-slate-100" : "text-slate-900"}`}>
              Asia Link
            </h3>
            <p className={`text-[9px] sm:text-[10px] font-mono leading-none mt-0.5 ${isDark ? "text-slate-500" : "text-[#e31e24]"}`}>
              CMS CONTROL-HUB
            </p>
          </div>

          {/* Sidebar Toggle Button for Desktop */}
          <button
            onClick={toggleSidebar}
            className={`hidden lg:flex p-1.5 ml-4 rounded-xl border cursor-pointer transition-colors ${
              isDark 
                ? "bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-850" 
                : "bg-white border-slate-205 text-slate-500 hover:text-slate-900 hover:bg-slate-50"
            }`}
            title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isSidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Right side buttons with theme toggle inside the nav bar */}
        <div className="flex items-center gap-2">
          {onToggleTheme && (
            <button
              onClick={onToggleTheme}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                isDark 
                  ? "bg-slate-900 border-slate-800 text-amber-400 hover:text-amber-300 hover:bg-slate-850" 
                  : "bg-slate-50 border-slate-205 text-slate-700 hover:text-slate-900 hover:bg-slate-100 shadow-xs"
              }`}
              title="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}
        </div>
      </header>

      <div className="flex flex-1 lg:min-h-0 items-stretch overflow-hidden">
        {/* LEFTSIDEBAR COLUMNS */}
        <div className={`hidden lg:flex ${isSidebarCollapsed ? "w-20" : "w-64"} border-r shrink-0 flex-col justify-between lg:h-full lg:overflow-y-auto transition-all duration-300 ${
          isDark ? "border-slate-900 bg-slate-950/25" : "border-slate-100 bg-slate-50/40"
        }`}>
          <div>
            {/* Vertically Aligned Interactive Nav Group */}
            <nav className={`${isSidebarCollapsed ? "p-2" : "p-4"} space-y-1`}>
              {[
                { id: "overview", label: "System Overview", icon: LayoutDashboard },
                { id: "demands", label: "Active Demands", icon: FileCheck },
                { id: "messages", label: "Contact Inquiries", icon: Mail },
                { id: "notices", label: "Notice Board", icon: Info },
                { id: "site-setup", label: "Site Setup", icon: Sliders },
                { id: "team", label: "Our Team", icon: Users },
                { id: "gallery", label: "Gallery & Stories", icon: Image },
                { id: "company-details", label: "Company Details", icon: Settings },
                { id: "pdf", label: "Company Profile PDF", icon: FileText },
                { id: "root-settings", label: "Root Controls", icon: Lock },
              ].map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={async () => {
                      await switchTab(tab.id as any);
                    }}
                    className={`w-full ${isSidebarCollapsed ? "px-2 py-3 justify-center" : "px-4 py-3 justify-start text-left gap-3"} text-xs font-extrabold flex items-center transition-all rounded-xl border relative cursor-pointer ${
                      isActive
                        ? isDark
                          ? "bg-[#e31e24]/10 border-[#e31e24]/20 text-[#e31e24]"
                          : "bg-[#e31e24]/5 border-[#e31e24]/15 text-[#e31e24]"
                        : isDark
                          ? "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                          : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
                    }`}
                    title={isSidebarCollapsed ? tab.label : undefined}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-3 bottom-3 w-1 bg-[#e31e24] rounded-r-md" />
                    )}
                    <TabIcon className="w-4 h-4 shrink-0" />
                    {!isSidebarCollapsed && <span className="truncate">{tab.label}</span>}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Persistent Return Button at bottom of sidebar */}
          <div className={`${isSidebarCollapsed ? "p-2" : "p-4"} border-t space-y-2 ${isDark ? "border-slate-900" : "border-slate-150"}`}>
            <button
              onClick={handleLogout}
              className={`w-full ${isSidebarCollapsed ? "px-2 py-2.5 justify-center" : "px-4 py-2.5 justify-center gap-1.5"} rounded-xl text-xs font-extrabold flex items-center transition-all cursor-pointer border ${
                isDark 
                  ? "bg-red-950/20 border-red-900/40 text-red-400 hover:bg-[#e31e24]/20 hover:text-red-300" 
                  : "bg-red-50 border-red-100 text-[#e31e24] hover:bg-red-100"
              }`}
              title={isSidebarCollapsed ? "Sign Out" : undefined}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              {!isSidebarCollapsed && <span>Sign Out</span>}
            </button>
            <button
              onClick={async () => {
                await handleAutoSave();
                onExit();
              }}
              className={`w-full ${isSidebarCollapsed ? "px-2 py-2.5 justify-center" : "px-4 py-2.5 justify-center gap-1.5"} rounded-xl text-xs font-extrabold flex items-center transition-all cursor-pointer border ${
                isDark 
                  ? "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850 hover:text-white" 
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              }`}
              title={isSidebarCollapsed ? "Exit Panel" : undefined}
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              {!isSidebarCollapsed && <span>Exit Panel</span>}
            </button>
          </div>
        </div>

        {/* RIGHT WORKSPACE ELEMENT */}
        <div className="flex-1 flex flex-col lg:h-full lg:overflow-hidden min-h-0 w-full max-w-full overflow-x-hidden">
          {/* Main Workspace content viewport rendering */}
          <div className="p-4 lg:p-8 flex-1 overflow-y-auto min-h-0 scroll-smooth w-full max-w-full overflow-x-hidden">
            {/* Elegant Section Header inside the content section */}
            <div className="mb-6 pb-5 border-b border-dashed border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className={`text-lg sm:text-2xl font-black tracking-tight capitalize ${isDark ? "text-slate-100" : "text-slate-900"}`}>
                  {activeTab === "overview" && "Asia Link System Overview Dashboard"}
                  {activeTab === "demands" && "Active Vacancy Deployments"}
                  {activeTab === "messages" && "Contact Form Inquiries (Database)"}
                  {activeTab === "subscribers" && "Alerting & Sourcing Email Subscribers"}
                  {activeTab === "notices" && "Notice Board Alerts & Compliances"}
                  {activeTab === "site-setup" && "Site Setup & Content Modules"}
                  {activeTab === "team" && "Core Administrative Team Profile"}
                  {activeTab === "pdf" && "Company Profile Document Database"}
                  {activeTab === "gallery" && "Corporate Gallery & Operational Milestones"}
                  {activeTab === "root-settings" && "Root Administration Controls"}
                  {activeTab === "company-details" && "Corporate Contact & Map Hub"}
                </h2>
                <p className={`text-xs font-mono mt-1 ${isDark ? "text-slate-500" : "text-slate-500"}`}>
                  {activeTab === "overview" && "System status and performance metrics."}
                  {activeTab === "demands" && "Deploy or edit international recruitment vacancies."}
                  {activeTab === "messages" && "Manage contact form inquiries and send replies."}
                  {activeTab === "subscribers" && "Manage sourcing alert subscriptions, suspension states, and registered email lists."}
                  {activeTab === "notices" && "Publish official announcements and rules."}
                  {activeTab === "site-setup" && "Manage global affiliates, specializations, procedures, legal documents, and site texts."}
                  {activeTab === "team" && "Configure leadership bios and team photos."}
                  {activeTab === "pdf" && "Upload and update corporate profiles."}
                  {activeTab === "gallery" && "Upload and describe corporate milestones and campaigns."}
                  {activeTab === "root-settings" && "Configure administrator credentials and SMTP email settings."}
                  {activeTab === "company-details" && "Manage company contact information and office coordinates."}
                </p>
              </div>

              {/* Dynamic Live Sync Badge for Auto-Updating Databases */}
              {(activeTab === "overview" || activeTab === "demands" || activeTab === "messages" || activeTab === "subscribers") && (
                <div className={`self-start md:self-auto flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[9px] font-bold tracking-widest uppercase transition-all duration-300 ${
                  isDark 
                    ? "bg-slate-900/60 border-slate-800 text-slate-300" 
                    : "bg-slate-50 border-slate-150 text-slate-600 shadow-2xs"
                }`}>
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                  </span>
                  <span className="font-sans font-bold">Live DB Sync</span>
                </div>
              )}
            </div>
        
        {/* ======================================= */}
        {/* TAB: SYSTEM OVERVIEW (DASHBOARD) */}
        {/* ======================================= */}
        {activeTab === "overview" && (() => {
          const activeDemandsCount = localVacancies.length;
          const applicationsCount = applications.length;
          
          const activeMessages = messages.filter(m => !m.replyText);
          const resolvedMessages = messages.filter(m => m.replyText);
          
          const activeTicketsCount = activeMessages.length;
          const resolvedTicketsCount = resolvedMessages.length;
          const totalTicketsCount = messages.length;
          const responseRate = totalTicketsCount > 0 
            ? Math.round((resolvedTicketsCount / totalTicketsCount) * 100) 
            : 0;

          const notifications = [
            ...messages.map(msg => ({
              id: `msg-${msg.id}`,
              type: "inquiry" as const,
              title: msg.name,
              subject: msg.subject || "No Subject",
              date: msg.date || msg.submittedAt || msg.createdAt,
              resolved: !!msg.replyText,
              original: msg
            })),
            ...applications.map(app => ({
              id: `app-${app.id}`,
              type: "application" as const,
              title: app.fullName,
              subject: `Applied for ${app.selectedJobTitle}`,
              date: app.submittedAt,
              resolved: false,
              original: app
            }))
          ].sort((a, b) => {
            const dateA = a.date ? new Date(a.date).getTime() : 0;
            const dateB = b.date ? new Date(b.date).getTime() : 0;
            return dateB - dateA;
          }).slice(0, 25);

          return (
            <div className="space-y-8 animate-fade-in pb-12">
              {/* Telemetry Metrics Row (4/4 Grid Layout) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Active Demands Card */}
                <div className={`p-5 rounded-2xl border transition-all hover:shadow-md ${
                  isDark 
                    ? "bg-slate-900/40 border-slate-800 hover:border-slate-700 text-white" 
                    : "bg-white border-slate-150 shadow-xs hover:border-slate-200 text-slate-900"
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-black tracking-widest uppercase text-slate-400">Demands</span>
                    <div className="p-1.5 bg-red-500/10 rounded-lg text-[#e31e24]">
                      <FileCheck className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black tracking-tight">{activeDemandsCount}</h3>
                  <p className="text-[10px] font-mono text-slate-500 mt-1">Active global quotas</p>
                  <button
                    onClick={() => setActiveTab("demands")}
                    className="mt-3 text-[11px] font-bold text-[#e31e24] hover:underline flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <span>Manage Demands</span>
                    <span>&rarr;</span>
                  </button>
                </div>

                {/* Job Applications Card */}
                <div className={`p-5 rounded-2xl border transition-all hover:shadow-md ${
                  isDark 
                    ? "bg-slate-900/40 border-slate-800 hover:border-slate-700 text-white" 
                    : "bg-white border-slate-150 shadow-xs hover:border-slate-200 text-slate-900"
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-black tracking-widest uppercase text-slate-400">Applications</span>
                    <div className="p-1.5 bg-blue-500/10 rounded-lg text-blue-500">
                      <FileText className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black tracking-tight">{applicationsCount}</h3>
                  <p className="text-[10px] font-mono text-slate-500 mt-1">CVs & passports filed</p>
                </div>

                {/* Active Support Tickets Card */}
                <div className={`p-5 rounded-2xl border transition-all hover:shadow-md ${
                  isDark 
                    ? "bg-slate-900/40 border-slate-800 hover:border-slate-700 text-white" 
                    : "bg-white border-slate-150 shadow-xs hover:border-slate-200 text-slate-900"
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-black tracking-widest uppercase text-slate-400">Active Tickets</span>
                    <div className="p-1.5 bg-amber-500/10 rounded-lg text-amber-500">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-amber-500">{activeTicketsCount}</h3>
                  <p className="text-[10px] font-mono text-slate-500 mt-1">Pending response</p>
                  <button
                    onClick={() => {
                      setActiveTab("messages");
                      setMessageSubTab("active");
                    }}
                    className="mt-3 text-[11px] font-bold text-amber-500 hover:underline flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <span>Manage Active Tickets</span>
                    <span>&rarr;</span>
                  </button>
                </div>

                {/* Subscribers Card */}
                <div className={`p-5 rounded-2xl border transition-all hover:shadow-md ${
                  isDark 
                    ? "bg-slate-900/40 border-slate-800 hover:border-slate-700 text-white" 
                    : "bg-white border-slate-150 shadow-xs hover:border-slate-200 text-slate-900"
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-black tracking-widest uppercase text-slate-400">Subscribers</span>
                    <div className="p-1.5 bg-cyan-500/10 rounded-lg text-cyan-500">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-cyan-500">{subscribers.length}</h3>
                  <p className="text-[10px] font-mono text-slate-500 mt-1">Active alert list</p>
                  <button
                    onClick={() => {
                      setActiveTab("subscribers");
                    }}
                    className="mt-3 text-[11px] font-bold text-cyan-500 hover:underline flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <span>Manage Subscribers</span>
                    <span>&rarr;</span>
                  </button>
                </div>
              </div>
              {/* Bento Grid layout for Logs and Inquiries */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Notification List - 7cols */}
                <div className={`xl:col-span-7 p-6 rounded-2xl border flex flex-col justify-between ${
                  isDark ? "bg-slate-900/20 border-slate-800" : "bg-white border-slate-150 shadow-xs"
                }`}>
                  <div>
                    <div className="flex items-center justify-between mb-6 border-b border-dashed border-slate-200 dark:border-slate-800 pb-4">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-[#e31e24] animate-pulse" />
                        <h3 className={`text-sm font-bold ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                          Notification
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-3">
                        <button 
                          onClick={() => {
                            document.getElementById("activity-logs-container")?.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="text-[10px] font-black tracking-wider text-slate-400 hover:text-[#e31e24] cursor-pointer uppercase flex items-center gap-1 transition-all"
                          title="Scroll to system activity log"
                        >
                          <Activity className="w-3.5 h-3.5" />
                          <span>Logs</span>
                        </button>
                        <span className="text-slate-200 dark:text-slate-800">|</span>
                        <button 
                          onClick={() => setActiveTab("messages")}
                          className="text-[10px] font-black tracking-wider text-[#e31e24] hover:underline cursor-pointer uppercase"
                        >
                          Inbox
                        </button>
                      </div>
                    </div>

                    {isLoadingMessages || isLoadingApps ? (
                      <div className="flex flex-col items-center justify-center py-20 space-y-2">
                        <svg className="animate-spin h-5 w-5 text-[#e31e24]" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        <span className="text-[10px] font-mono text-slate-500">Retrieving Notification Feed...</span>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="text-center py-16 text-xs text-slate-400 font-mono">
                        No recent notifications found.
                      </div>
                    ) : (
                      <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1 scrollbar-thin divide-y divide-dashed divide-slate-100 dark:divide-slate-800">
                        {notifications.map((notif, idx) => {
                          const isMsg = notif.type === "inquiry";
                          return (
                            <div key={notif.id || idx} className="pt-4 first:pt-0 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                              <div className="space-y-1 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className={`text-xs font-bold ${isDark ? "text-slate-100" : "text-slate-900"}`}>
                                    {notif.title}
                                  </span>
                                  <span className={`px-2 py-0.5 text-[8px] font-bold font-mono tracking-wider uppercase rounded-full ${
                                    isMsg 
                                      ? notif.resolved 
                                        ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" 
                                        : "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                                      : "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                                  }`}>
                                    {isMsg ? (notif.resolved ? "Resolved Msg" : "Pending Msg") : "Application"}
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-400">
                                    {notif.date ? new Date(notif.date).toLocaleDateString() : "Recent"}
                                  </span>
                                </div>
                                <p className={`text-[11px] font-medium leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                                  {notif.subject}
                                </p>
                                {isMsg && expandedInquiryIds[notif.original?.id] && (
                                  <div className={`mt-2 p-3 rounded-lg border text-[11px] space-y-2 leading-relaxed animate-fadeIn ${
                                    isDark ? "bg-slate-950/60 border-slate-800 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-700"
                                  }`}>
                                    <div>
                                      <span className="text-[9px] font-mono uppercase text-slate-400 block tracking-wider">Inquirer Coordinates</span>
                                      <span className={`font-bold ${isDark ? "text-white" : "text-slate-900"}`}>{notif.original?.name}</span>
                                      <span className="text-slate-400 font-mono text-[10px] ml-1.5">
                                        ({notif.original?.email}{notif.original?.phone ? ` | ${notif.original?.phone}` : ""})
                                      </span>
                                    </div>
                                    <div className={`whitespace-pre-wrap select-text font-mono text-[10px] p-2.5 rounded-md border ${
                                      isDark ? "bg-slate-950/80 border-slate-900" : "bg-white border-slate-200"
                                    }`}>
                                      {notif.original?.message}
                                    </div>
                                    {notif.original?.replyText && (
                                      <div className={`p-2 rounded-md border text-[10px] ${
                                        isDark ? "bg-emerald-950/20 border-emerald-900/30 text-emerald-400" : "bg-emerald-50 border-emerald-100 text-emerald-800"
                                      }`}>
                                        <span className="font-bold uppercase font-mono text-[8px] block text-emerald-500">SMTP Response Log:</span>
                                        <div className="font-mono mt-0.5 whitespace-pre-wrap">{notif.original?.replyText}</div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="shrink-0 flex items-center gap-1.5">
                                {isMsg ? (
                                  <button
                                    onClick={() => {
                                      if (notif.original) {
                                        setSelectedInquiryDetail(notif.original);
                                        setActiveTab("messages");
                                        if (!notif.resolved) {
                                          setMessageSubTab("active");
                                          setActiveReplyId(notif.original.id);
                                        } else {
                                          setMessageSubTab("resolved");
                                        }
                                      }
                                    }}
                                    className={`px-3 py-1.5 text-[10px] font-black tracking-widest uppercase rounded-lg border flex items-center gap-1.5 transition-all cursor-pointer ${
                                      notif.resolved
                                        ? isDark
                                          ? "border-slate-800 text-slate-400 bg-slate-900/20 hover:text-white hover:bg-slate-900/60"
                                          : "border-slate-200 text-slate-500 bg-slate-50 hover:bg-slate-100 hover:text-slate-850"
                                        : isDark
                                          ? "border-amber-500/20 text-amber-500 bg-amber-500/5 hover:bg-amber-500/10"
                                          : "border-amber-200 text-amber-600 bg-amber-500/5 hover:bg-amber-500/10"
                                    }`}
                                  >
                                    {notif.resolved ? <Eye className="w-3.5 h-3.5" /> : <Reply className="w-3.5 h-3.5" />}
                                    <span>{notif.resolved ? "View full" : "Reply now"}</span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => {
                                      const matchedVac = localVacancies.find(v => {
                                        if (notif.original.selectedJobTitle === v.title) return true;
                                        return v.subJobs?.some((sub: any) => sub.jobTitle === notif.original.selectedJobTitle);
                                      });
                                      if (matchedVac) {
                                        setActiveTab("demands");
                                        setViewingVacancyAppsId(matchedVac.id);
                                      } else {
                                        setActiveTab("demands");
                                        setViewingVacancyAppsId(null);
                                      }
                                    }}
                                    className={`px-3 py-1.5 text-[10px] font-black tracking-widest uppercase rounded-lg border flex items-center gap-1.5 transition-all cursor-pointer ${
                                      isDark
                                        ? "border-blue-500/20 text-blue-400 bg-blue-500/5 hover:bg-blue-500/10"
                                        : "border-blue-200 text-blue-600 bg-blue-50/50 hover:bg-blue-100"
                                    }`}
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>View App</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Admin Activity Log - 5cols */}
                <div id="activity-logs-container" className={`xl:col-span-5 p-6 rounded-2xl border flex flex-col justify-between ${
                  isDark ? "bg-slate-900/20 border-slate-800" : "bg-white border-slate-150 shadow-xs"
                }`}>
                  <div>
                    <div className="flex items-center justify-between mb-6 border-b border-dashed border-slate-200 dark:border-slate-800 pb-4">
                      <div className="flex items-center gap-2">
                        <Activity className="w-4 h-4 text-[#e31e24]" />
                        <h3 className={`text-sm font-bold ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                          System Activity Logs
                        </h3>
                      </div>
                    </div>

                    <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
                      {activityLogs.map((log) => {
                        let categoryBadge = "bg-slate-500/10 text-slate-500 border-slate-500/10";
                        if (log.category === "auth") categoryBadge = "bg-red-500/10 text-[#e31e24] border-red-500/10";
                        if (log.category === "database") categoryBadge = "bg-blue-500/10 text-blue-500 border-blue-500/10";
                        if (log.category === "inquiry") categoryBadge = "bg-amber-500/10 text-amber-500 border-amber-500/10";
                        if (log.category === "vacancy") categoryBadge = "bg-indigo-500/10 text-indigo-500 border-indigo-500/10";
                        if (log.category === "settings") categoryBadge = "bg-emerald-500/10 text-emerald-500 border-emerald-500/10";

                        return (
                          <div key={log.id} className="flex items-start gap-3 text-xs leading-relaxed">
                            <span className={`px-2 py-0.5 text-[8px] font-bold font-mono tracking-widest uppercase rounded border shrink-0 mt-0.5 ${categoryBadge}`}>
                              {log.category}
                            </span>
                            <div className="flex-1 space-y-0.5">
                              <p className={`font-semibold ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                                {log.action}
                              </p>
                              <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatRelativeTime(log.timestamp)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-dashed border-slate-200 dark:border-slate-800 mt-6 flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>Audit Scope: All Administrative Actions</span>
                    <span>Logs count: {activityLogs.length}</span>
                  </div>
                </div>
              </div>

            </div>
          );
        })()}

        {/* ======================================= */}
        {/* TAB: ALERT SUBSCRIBERS */}
        {/* ======================================= */}
        {activeTab === "subscribers" && (
          <div className="space-y-6 w-full max-w-full animate-fade-in pb-12">
            <div className={`p-6 rounded-2xl border ${
              isDark ? "bg-slate-900/20 border-slate-800" : "bg-white border-slate-150 shadow-xs"
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-dashed border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-cyan-500/10 rounded-xl text-cyan-500">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`text-base font-bold ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                      Manage Sourcing &amp; Alerts Subscribers
                    </h3>

                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded-lg border ${
                    isDark ? "bg-cyan-950/40 border-cyan-800/30 text-cyan-400" : "bg-cyan-50 border-cyan-150 text-[#0073aa]"
                  }`}>
                    {subscribers.length} Subscribers Filed
                  </span>
                  <button
                    onClick={loadSubscribers}
                    disabled={isLoadingSubscribers}
                    className={`p-2 rounded-lg border text-xs transition-all hover:bg-slate-500/5 cursor-pointer flex items-center justify-center ${
                      isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-700"
                    }`}
                    title="Sync Subscribers Database"
                  >
                    <Globe className={`w-3.5 h-3.5 ${isLoadingSubscribers ? "animate-spin text-cyan-500" : ""}`} />
                  </button>
                </div>
              </div>

              {/* Real-time search filter */}
              {subscribers.length > 0 && (
                <div className="mb-6">
                  <div className="relative">
                    <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search subscribers by email address..."
                      value={subscriberSearch}
                      onChange={(e) => setSubscriberSearch(e.target.value)}
                      className={`w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border focus:outline-hidden focus:ring-1 ${
                        isDark 
                          ? "bg-slate-950/40 border-slate-800 text-slate-200 focus:ring-cyan-500" 
                          : "bg-white border-slate-200 text-slate-800 focus:ring-[#0073aa]"
                      }`}
                    />
                  </div>
                </div>
              )}

              {isLoadingSubscribers && subscribers.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto animate-pulse" />
                  <p className="text-[11px] font-mono text-slate-500">Retrieving subscriber lists...</p>
                </div>
              ) : subscribers.length === 0 ? (
                <div className="text-center py-14 space-y-3 border border-dashed border-slate-250 dark:border-slate-800/60 rounded-xl">
                  <Mail className="w-10 h-10 text-slate-400 mx-auto" />
                  <p className={`text-xs font-semibold ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                    No active subscribers in database.
                  </p>
                  <p className="text-[10.5px] text-slate-450 max-w-sm mx-auto">
                    Subscribers who sign up via the active careers sidecar form will be indexed and populated here in real-time.
                  </p>
                </div>
              ) : (() => {
                const filtered = subscribers.filter(sub => {
                  if (!subscriberSearch.trim()) return true;
                  return sub.email?.toLowerCase().includes(subscriberSearch.toLowerCase().trim());
                });

                if (filtered.length === 0) {
                  return (
                    <div className="text-center py-14 space-y-3 border border-dashed border-slate-250 dark:border-slate-800/60 rounded-xl">
                      <Search className="w-10 h-10 text-slate-400 mx-auto" />
                      <p className={`text-xs font-semibold ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                        No matching subscribers found.
                      </p>
                      <p className="text-[10.5px] text-slate-450 max-w-sm mx-auto">
                        Try typing a different email query.
                      </p>
                    </div>
                  );
                }

                const totalPages = Math.ceil(filtered.length / subscribersPerPage);
                const activePageSubscribers = filtered.slice(
                  (subscriberPage - 1) * subscribersPerPage,
                  subscriberPage * subscribersPerPage
                );

                return (
                  <div className="space-y-6">
                    <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800/50">
                      <table className="w-full text-left border-collapse text-xs font-sans">
                        <thead>
                          <tr className={`border-b border-slate-200 dark:border-slate-800 ${isDark ? "bg-slate-950/40 text-slate-400" : "bg-slate-50 text-slate-500"}`}>
                            <th className="px-4 py-3 font-bold uppercase tracking-wider text-[9px]">Subscriber Email</th>
                            <th className="px-4 py-3 font-bold uppercase tracking-wider text-[9px]">Registered At</th>
                            <th className="px-4 py-3 font-bold uppercase tracking-wider text-[9px]">Alerting Status</th>
                            <th className="px-4 py-3 font-bold uppercase tracking-wider text-[9px] text-right">Administrative Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                          {activePageSubscribers.map((sub) => (
                            <tr key={sub.id} className={`hover:bg-slate-500/5 transition-colors ${isDark ? "text-slate-300" : "text-slate-750"}`}>
                              <td className="px-4 py-3.5 font-semibold font-mono">{sub.email}</td>
                              <td className="px-4 py-3.5 text-[11px] text-slate-400">
                                {new Date(sub.subscribedAt || sub.createdAt || Date.now()).toLocaleDateString("en-US", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit"
                                })}
                              </td>
                              <td className="px-4 py-3.5">
                                {(sub.status === "banned" || sub.banned) ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-red-500/10 border border-red-500/20 text-red-500">
                                    ● Suspended / Banned
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 animate-pulse">
                                    ● Live Alerts Enabled
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3.5 text-right font-sans">
                                <div className="flex items-center justify-end gap-2">
                                  {(sub.status === "banned" || sub.banned) ? (
                                    <button
                                      onClick={() => handleUnbanSubscriber(sub.id)}
                                      className="px-2.5 py-1 text-[10px] font-black tracking-wide rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/20 cursor-pointer"
                                    >
                                      Unban Subscriber
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => handleBanSubscriber(sub.id)}
                                      className="px-2.5 py-1 text-[10px] font-black tracking-wide rounded bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 cursor-pointer"
                                    >
                                      Ban &amp; Notify
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleDeleteSubscriber(sub.id)}
                                    className="px-2.5 py-1 text-[10px] font-black tracking-wide rounded border border-slate-200 dark:border-slate-800 hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer"
                                  >
                                    Delete Profile
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between mt-4 border-t border-dashed border-slate-200 dark:border-slate-800 pt-4 text-[11px] font-mono text-slate-400">
                        <span>
                          Page {subscriberPage} of {totalPages} ({filtered.length} total)
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSubscriberPage(prev => Math.max(1, prev - 1))}
                            disabled={subscriberPage === 1}
                            className={`px-3 py-1.5 rounded-lg border flex items-center gap-1 cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                              isDark 
                                ? "border-slate-800 text-slate-300 hover:bg-slate-800/50" 
                                : "border-slate-200 text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <span>Previous</span>
                          </button>
                          <button
                            onClick={() => setSubscriberPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={subscriberPage === totalPages}
                            className={`px-3 py-1.5 rounded-lg border flex items-center gap-1 cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                              isDark 
                                ? "border-slate-800 text-slate-300 hover:bg-slate-800/50" 
                                : "border-slate-200 text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <span>Next</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* ======================================= */}
        {/* TAB 1: ACTIVE DEMANDS & VACANCIES */}
        {/* ======================================= */}
        {activeTab === "demands" && (
          <div className="space-y-6 w-full max-w-full overflow-x-hidden">
            {viewingVacancyAppsId ? (
              (() => {
                const selectedVacancy = localVacancies.find(v => v.id === viewingVacancyAppsId);
                const selectedVacancyApps = selectedVacancy 
                  ? applications.filter(app => {
                      if (app.selectedJobTitle === selectedVacancy.title) return true;
                      if (selectedVacancy.subJobs && Array.isArray(selectedVacancy.subJobs)) {
                        return selectedVacancy.subJobs.some((sub: any) => sub.jobTitle === app.selectedJobTitle);
                      }
                      return false;
                    })
                  : [];
                const filteredApps = selectedVacancyApps.filter(app => {
                  const query = candidateSearchQuery.toLowerCase();
                  return (
                    app.fullName?.toLowerCase().includes(query) ||
                    app.email?.toLowerCase().includes(query) ||
                    app.phone?.toLowerCase().includes(query) ||
                    app.passportNo?.toLowerCase().includes(query) ||
                    app.academicQualification?.toLowerCase().includes(query) ||
                    app.experience?.toLowerCase().includes(query)
                  );
                });

                return (
                  <div className="space-y-6 animate-fadeIn w-full max-w-full overflow-x-hidden">
                    {/* Back Button & Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-500/5 p-4 rounded-xl border border-slate-500/10">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => {
                            setViewingVacancyAppsId(null);
                            setCandidateSearchQuery("");
                          }}
                          className={`p-2 rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold ${
                            isDark 
                              ? "bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-850" 
                              : "bg-white border-slate-205 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <ArrowLeft className="w-4 h-4" />
                          <span>Back to Active Demands</span>
                        </button>
                        <div className="h-6 w-[1px] bg-slate-500/20" />
                        <div>
                          <h4 className={`text-sm font-extrabold ${isDark ? "text-white" : "text-slate-900"}`}>
                            {selectedVacancy?.title || "Vacancy Details"}
                          </h4>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {selectedVacancy?.companyName} • {selectedVacancy?.location}
                          </p>
                        </div>
                      </div>

                      {/* Summary Metrics */}
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-mono border ${
                          isDark ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-400" : "bg-cyan-50 border-cyan-150 text-cyan-700"
                        }`}>
                          Applications Sourced: <b>{selectedVacancyApps.length}</b>
                        </span>
                        {selectedVacancy && ((selectedVacancy.positionsMale || 0) + (selectedVacancy.positionsFemale || 0)) > 0 && (
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-mono border ${
                            isDark ? "bg-slate-800/40 border-slate-800/60 text-slate-400" : "bg-slate-100 border-slate-200 text-slate-600"
                          }`}>
                            Demand Quota: <b>{((selectedVacancy.positionsMale || 0) + (selectedVacancy.positionsFemale || 0))} openings</b>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Excel Sheet Controller Toolbar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-500/5 p-4 rounded-xl border border-slate-500/10">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-500">
                          <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className={`text-xs font-black tracking-tight ${isDark ? "text-slate-100" : "text-slate-900"}`}>
                            APPLICANT DIRECTORY SPREADSHEET
                          </h4>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="relative flex h-1.5 w-1.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                            </span>
                            <p className={`text-[10px] font-mono ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                              Spreadsheet View • Live database collection sync active
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Clean & Simplified Export Commands */}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => {
                            if (filteredApps.length === 0) {
                              notifyError("No candidate data available to export.");
                              return;
                            }
                            try {
                              const title = selectedVacancy?.title || "Vacancy_Applicants";
                              
                              const uniqueCompanies = Array.from(new Set(filteredApps.map(app => {
                                const matchedVac = localVacancies.find(v => {
                                  if (v.title === app.selectedJobTitle) return true;
                                  if (v.subJobs && Array.isArray(v.subJobs)) {
                                    return v.subJobs.some((sub: any) => sub.jobTitle === app.selectedJobTitle);
                                  }
                                  return false;
                                });
                                return matchedVac?.companyName || selectedVacancy?.companyName || "";
                              }).filter(Boolean)));
                              const companyHeaderDisplay = uniqueCompanies.length > 0 
                                ? uniqueCompanies.join(", ") 
                                : (selectedVacancy?.companyName || "N/A");

                              // Recruiter Company Header Rows for the XLSX Document
                              const wsRows = [
                                ["RECRUITER PROFILE:", "ASIA LINK SERVICES PVT. LTD."],
                                ["Govt. License No:", "1249/074/075"],
                                ["Office Address:", cmsData?.contactInfo?.address || "Kathmandu, Nepal"],
                                ["Official Telephone:", cmsData?.contactInfo?.phone || "+977-1-4515281"],
                                ["Contact Email:", cmsData?.contactInfo?.email || "info@asialink.com.np"],
                                ["Corporate Website:", cmsData?.contactInfo?.website || "www.asialink.com.np"],
                                ["Recruitment Pool:", title],
                                ["Employer Company:", companyHeaderDisplay],
                                ["Export Date/Time:", new Date().toLocaleString()],
                                [], // spacing separator row
                                // Data Header Row
                                [
                                  "S.No",
                                  "Application ID",
                                  "Candidate Name",
                                  "Applied Position",
                                  "Email Address",
                                  "Contact Number",
                                  "Passport Number",
                                  "Date of Birth",
                                  "Permanent Address",
                                  "Academic Qualifications",
                                  "Work Experience Summary",
                                  "Applied Date",
                                  "Photo URL",
                                  "Passport File Copy",
                                  "Resume / CV Copy"
                                ]
                              ];

                              // Map actual candidate records
                              filteredApps.forEach((app, index) => {
                                wsRows.push([
                                  index + 1,
                                  app.id,
                                  app.fullName,
                                  app.selectedJobTitle || "N/A",
                                  app.email,
                                  app.phone,
                                  app.passportNo || "N/A",
                                  app.dateOfBirth || "N/A",
                                  app.permanentAddress || "N/A",
                                  app.academicQualification || "N/A",
                                  app.experience || "N/A",
                                  new Date(app.submittedAt).toLocaleDateString(),
                                  app.photoUrl ? `${window.location.origin}${app.photoUrl}` : "None",
                                  app.passportUrl ? `${window.location.origin}${app.passportUrl}` : "None",
                                  app.cvUrl ? `${window.location.origin}${app.cvUrl}` : "None"
                                ]);
                              });

                              const ws = XLSX.utils.aoa_to_sheet(wsRows);
                              const wb = XLSX.utils.book_new();
                              XLSX.utils.book_append_sheet(wb, ws, "Sourced Candidates");

                              // Auto widths
                              ws["!cols"] = [
                                { wch: 8 },  // S.No
                                { wch: 25 }, // ID / Company details text
                                { wch: 25 }, // Name
                                { wch: 25 }, // Applied Position
                                { wch: 25 }, // Email
                                { wch: 18 }, // Phone
                                { wch: 16 }, // Passport No
                                { wch: 14 }, // DOB
                                { wch: 28 }, // Address
                                { wch: 35 }, // Qualifications
                                { wch: 35 }, // Experience
                                { wch: 14 }, // Date
                                { wch: 40 }, // Photo URL
                                { wch: 40 }, // Passport URL
                                { wch: 40 }  // CV URL
                              ];

                              XLSX.writeFile(wb, `${title.replace(/\s+/g, "_")}_Applicants_Report.xlsx`);
                              notifySuccess("Successfully exported Microsoft Excel (.xlsx) file with Recruiter Company Details!");
                            } catch (err: any) {
                              notifyError(`Excel Export Failed: ${err.message}`);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-all bg-emerald-600 hover:bg-emerald-700 text-white border-transparent cursor-pointer"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>Export XLSX</span>
                        </button>

                        <button
                          onClick={() => {
                            if (filteredApps.length === 0) {
                              notifyError("No candidate data available to export.");
                              return;
                            }
                            const title = selectedVacancy?.title || "Vacancy Applicants";
                            
                            const uniqueCompanies = Array.from(new Set(filteredApps.map(app => {
                              const matchedVac = localVacancies.find(v => {
                                if (v.title === app.selectedJobTitle) return true;
                                if (v.subJobs && Array.isArray(v.subJobs)) {
                                  return v.subJobs.some((sub: any) => sub.jobTitle === app.selectedJobTitle);
                                  }
                                return false;
                              });
                              return matchedVac?.companyName || selectedVacancy?.companyName || "";
                            }).filter(Boolean)));
                            const companyHeaderDisplay = uniqueCompanies.length > 0 
                              ? uniqueCompanies.join(", ") 
                              : (selectedVacancy?.companyName || "N/A");

                            const printWindow = window.open("", "_blank");
                            if (!printWindow) {
                              notifyError("Please allow pop-ups to print reports.");
                              return;
                            }

                            const rowsHtml = filteredApps.map((app, index) => `
                              <tr>
                                <td style="text-align: center; font-weight: bold; font-family: monospace;">${index + 1}</td>
                                <td>
                                  <b style="color: #0f172a; font-size: 13px;">${app.fullName}</b>
                                  <div style="font-size: 10px; color: #64748b; font-family: monospace; margin-top: 2px;">ID: ${app.id}</div>
                                </td>
                                <td>
                                  <span style="font-weight: 500; display: block; color: #0f172a;">${app.selectedJobTitle || "N/A"}</span>
                                </td>
                                <td><a href="mailto:${app.email}" style="color: #2563eb; text-decoration: none;">${app.email}</a></td>
                                <td style="font-family: monospace;">${app.phone}</td>
                                <td style="font-family: monospace; font-weight: bold;">${app.passportNo || "N/A"}</td>
                                <td style="font-family: monospace;">${app.dateOfBirth || "N/A"}</td>
                                <td style="font-size: 11px;">${app.permanentAddress || "N/A"}</td>
                                <td style="font-size: 11px; max-width: 150px; white-space: normal; word-break: break-word;">${app.academicQualification || "N/A"}</td>
                                <td style="font-size: 11px; max-width: 180px; white-space: normal; word-break: break-word;">${app.experience || "N/A"}</td>
                                <td style="text-align: center; font-size: 10px; line-height: 1.6;">
                                  <div style="margin-bottom: 2px;">Photo: <b style="color: ${app.photoUrl ? '#10b981' : '#f43f5e'}">${app.photoUrl ? '✓ YES' : '✗ NO'}</b></div>
                                  <div style="margin-bottom: 2px;">Passport: <b style="color: ${app.passportUrl ? '#10b981' : '#f43f5e'}">${app.passportUrl ? '✓ YES' : '✗ NO'}</b></div>
                                  <div>CV/Resume: <b style="color: ${app.cvUrl ? '#10b981' : '#f43f5e'}">${app.cvUrl ? '✓ YES' : '✗ NO'}</b></div>
                                </td>
                              </tr>
                            `).join("");

                            printWindow.document.write(`
                              <html>
                                <head>
                                  <title>Asia Link Services - Candidates Directory Report</title>
                                  <style>
                                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
                                    body {
                                      font-family: 'Inter', sans-serif;
                                      color: #0f172a;
                                      margin: 24px;
                                      background-color: #ffffff;
                                      -webkit-print-color-adjust: exact;
                                      print-color-adjust: exact;
                                    }
                                    .header {
                                      display: flex;
                                      justify-content: space-between;
                                      align-items: flex-start;
                                      border-bottom: 3px solid #e31e24;
                                      padding-bottom: 14px;
                                      margin-bottom: 24px;
                                    }
                                    .title-area h1 {
                                      font-size: 20px;
                                      font-weight: 700;
                                      letter-spacing: -0.02em;
                                      margin: 0;
                                      color: #e31e24;
                                    }
                                    .title-area h2 {
                                      font-size: 14px;
                                      font-weight: 600;
                                      margin: 4px 0 0 0;
                                      color: #1e293b;
                                    }
                                    .title-area p {
                                      font-size: 11px;
                                      color: #64748b;
                                      margin: 4px 0 0 0;
                                    }
                                    .meta-info {
                                      text-align: right;
                                      font-size: 11px;
                                      color: #475569;
                                      line-height: 1.5;
                                    }
                                    table {
                                      width: 100%;
                                      border-collapse: collapse;
                                      font-size: 11px;
                                      box-shadow: 0 1px 3px rgba(0,0,0,0.02);
                                    }
                                    th {
                                      background-color: #f8fafc;
                                      color: #475569;
                                      font-weight: 700;
                                      text-transform: uppercase;
                                      font-size: 10px;
                                      letter-spacing: 0.05em;
                                      border: 1px solid #cbd5e1;
                                      padding: 10px 8px;
                                      text-align: left;
                                    }
                                    td {
                                      border: 1px solid #e2e8f0;
                                      padding: 10px 8px;
                                      vertical-align: top;
                                      word-break: break-all;
                                      line-height: 1.4;
                                    }
                                    tr:nth-child(even) td {
                                      background-color: #f8fafc;
                                    }
                                    .footer {
                                      margin-top: 40px;
                                      border-top: 1px solid #e2e8f0;
                                      padding-top: 12px;
                                      font-size: 10px;
                                      color: #64748b;
                                      text-align: center;
                                      display: flex;
                                      justify-content: space-between;
                                    }
                                    @page {
                                      size: A4 landscape;
                                      margin: 1.2cm;
                                    }
                                  </style>
                                </head>
                                <body>
                                  <div class="header">
                                    <div class="title-area">
                                      <h1>ASIA LINK SERVICES PVT. LTD.</h1>
                                      <div style="font-size: 11px; color: #475569; margin-top: 4px; font-weight: 500;">
                                        Govt. License No: 1249/074/075 | ISO 9001:2015 Certified Agency
                                      </div>
                                      <div style="font-size: 10px; color: #64748b; margin-top: 2px;">
                                        Address: ${cmsData?.contactInfo?.address || "Kathmandu, Nepal"} | Tel: ${cmsData?.contactInfo?.phone || "+977-1-4515281"}
                                      </div>
                                      <div style="font-size: 10px; color: #64748b; margin-top: 1px;">
                                        Email: ${cmsData?.contactInfo?.email || "info@asialink.com.np"} | Web: ${cmsData?.contactInfo?.website || "www.asialink.com.np"}
                                      </div>
                                      <h2 style="margin-top: 12px; font-size: 14px; color: #1e293b; font-weight: 600;">Sourced Candidates Directory Report</h2>
                                      <p style="margin-top: 4px; font-size: 11px; color: #64748b;">Applied Vacancy: <b style="color: #0f172a;">${title}</b>${companyHeaderDisplay !== "N/A" ? ` | Employer Company: <b style="color: #0f172a;">${companyHeaderDisplay}</b>` : ""}</p>
                                    </div>
                                    <div class="meta-info">
                                      <p>Report Date: <b>${new Date().toLocaleString()}</b></p>
                                      <p>Total Filtered Records: <b>${filteredApps.length}</b></p>
                                    </div>
                                  </div>
                                  <table>
                                    <thead>
                                      <tr>
                                        <th style="width: 3%; text-align: center;">A: S.N.</th>
                                        <th style="width: 14%;">B: Candidate Name</th>
                                        <th style="width: 12%;">C: Applied Position</th>
                                        <th style="width: 13%;">D: Email Address</th>
                                        <th style="width: 9%;">E: Mobile Phone</th>
                                        <th style="width: 7%;">F: Passport No</th>
                                        <th style="width: 7%;">G: Date of Birth</th>
                                        <th style="width: 10%;">H: Permanent Address</th>
                                        <th style="width: 10%;">I: Qualifications</th>
                                        <th style="width: 11%;">J: Experience Profile</th>
                                        <th style="width: 4%; text-align: center;">K: Attachments</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      ${rowsHtml}
                                    </tbody>
                                  </table>
                                  <div class="footer">
                                    <span>Confidential Directory Statement • Authorized Personnel Only</span>
                                    <span>© Asia Link Services Pvt. Ltd.</span>
                                  </div>
                                  <script>
                                    window.onload = function() {
                                      window.print();
                                      setTimeout(function() { window.close(); }, 500);
                                    }
                                  </script>
                                </body>
                              </html>
                            `);
                            printWindow.document.close();
                            notifySuccess("Dispatched landscape PDF layout print window with Recruiter Company details!");
                          }}
                          className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                            isDark 
                              ? "bg-slate-900 border-slate-800 hover:border-slate-750 text-slate-200 hover:bg-slate-850" 
                              : "bg-white border-slate-205 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <Printer className="w-3.5 h-3.5 text-blue-500" />
                          <span>Export PDF / Print</span>
                        </button>
                      </div>
                    </div>

                    {/* Search Bar / Filter Bar */}
                    <div className="flex items-center gap-3 bg-slate-500/5 p-3 rounded-xl border border-slate-500/10 my-4">
                      <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
                      <input
                        type="text"
                        value={candidateSearchQuery}
                        onChange={(e) => setCandidateSearchQuery(e.target.value)}
                        placeholder="Filter candidates by name, email, phone, passport ID, credentials or cover letter keywords..."
                        className={`w-full bg-transparent border-none text-xs outline-none ${
                          isDark ? "text-white placeholder-slate-500" : "text-slate-900 placeholder-slate-400"
                        }`}
                      />
                      {candidateSearchQuery && (
                        <button
                          onClick={() => setCandidateSearchQuery("")}
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-500/10 text-slate-400 hover:text-white"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {/* Interactive Excel Sheet Grid Container */}
                    {filteredApps.length === 0 ? (
                      <div className={`p-16 text-center rounded-2xl border ${
                        isDark ? "border-slate-900 bg-slate-950/20" : "border-slate-150 bg-slate-50/50"
                      } space-y-3`}>
                        <Inbox className="w-10 h-10 text-slate-400 mx-auto" />
                        <h4 className={`text-sm font-extrabold ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                          No Candidate Matches Found
                        </h4>
                        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                          {selectedVacancyApps.length === 0
                            ? "No candidates have applied for this vacancy yet. As soon as applications are completed in the careers flow, they will be registered."
                            : "Your search filters do not match any candidates in this specific recruitment pool. Try tweaking your query parameters."}
                        </p>
                      </div>
                    ) : (
                      <div className={`border rounded-xl overflow-hidden w-full max-w-full block min-w-0 ${
                        isDark ? "border-slate-850 bg-slate-900/10" : "border-slate-200 bg-white"
                      }`}>
                        <div className="overflow-x-auto max-w-full w-full block min-w-0 scrollbar-thin touch-auto" style={{ WebkitOverflowScrolling: "touch" }}>
                          <table className="w-full border-collapse min-w-[1600px]">
                            {/* Column Letters Row (A, B, C...) */}
                            <thead>
                              <tr className={`border-b ${isDark ? "border-slate-800 bg-slate-950/40" : "border-slate-200 bg-slate-100/70"}`}>
                                <th className={`w-10 text-center font-mono text-[9px] font-bold border-r py-1 select-none ${
                                  isDark ? "border-slate-800 text-slate-500 bg-slate-950" : "border-slate-200 text-slate-400 bg-slate-150"
                                }`}>
                                  #
                                </th>
                                <th className={`w-14 text-center font-mono text-[9px] font-bold border-r select-none ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>A</th>
                                <th className={`w-48 text-left font-mono text-[9px] font-bold border-r select-none px-2 ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>B</th>
                                <th className={`w-44 text-left font-mono text-[9px] font-bold border-r select-none px-2 ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>C</th>
                                <th className={`w-44 text-left font-mono text-[9px] font-bold border-r select-none px-2 ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>D</th>
                                <th className={`w-36 text-left font-mono text-[9px] font-bold border-r select-none px-2 ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>E</th>
                                <th className={`w-32 text-left font-mono text-[9px] font-bold border-r select-none px-2 ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>F</th>
                                <th className={`w-28 text-left font-mono text-[9px] font-bold border-r select-none px-2 ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>G</th>
                                <th className={`w-44 text-left font-mono text-[9px] font-bold border-r select-none px-2 ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>H</th>
                                <th className={`w-52 text-left font-mono text-[9px] font-bold border-r select-none px-2 ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>I</th>
                                <th className={`w-64 text-left font-mono text-[9px] font-bold border-r select-none px-2 ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>J</th>
                                <th className={`w-36 text-center font-mono text-[9px] font-bold border-r select-none px-2 ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>K</th>
                                <th className={`w-56 text-center font-mono text-[9px] font-bold border-r select-none px-2 ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-400"}`}>L</th>
                                <th className="w-24 text-center font-mono text-[9px] font-bold select-none px-2 text-slate-500 dark:text-slate-500">M</th>
                              </tr>

                              {/* Column Text Labels Row */}
                              <tr className={`border-b text-[10px] ${isDark ? "border-slate-800 bg-slate-900/60" : "border-slate-200 bg-slate-50"}`}>
                                <th className={`font-mono font-normal border-r text-center py-2 ${isDark ? "border-slate-800 text-slate-500 bg-slate-950" : "border-slate-200 text-slate-400 bg-slate-150"}`}>
                                  SN
                                </th>
                                <th className={`font-semibold border-r text-center py-2 px-1 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>RECORD ID</th>
                                <th className={`font-semibold border-r text-left py-2 px-2.5 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>CANDIDATE NAME</th>
                                <th className={`font-semibold border-r text-left py-2 px-2.5 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>APPLIED POSITION</th>
                                <th className={`font-semibold border-r text-left py-2 px-2.5 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>EMAIL ADDRESS</th>
                                <th className={`font-semibold border-r text-left py-2 px-2.5 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>PHONE NUMBER</th>
                                <th className={`font-semibold border-r text-left py-2 px-2.5 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>PASSPORT NO</th>
                                <th className={`font-semibold border-r text-left py-2 px-2.5 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>DATE OF BIRTH</th>
                                <th className={`font-semibold border-r text-left py-2 px-2.5 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>PERMANENT ADDRESS</th>
                                <th className={`font-semibold border-r text-left py-2 px-2.5 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>ACADEMIC QUALS</th>
                                <th className={`font-semibold border-r text-left py-2 px-2.5 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>WORK EXPERIENCE</th>
                                <th className={`font-semibold border-r text-center py-2 px-2.5 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>DATE SOURCED</th>
                                <th className={`font-semibold border-r text-center py-2 px-2.5 ${isDark ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-600"}`}>ATTACHMENTS (PHOTO/PPT/CV)</th>
                                <th className={`font-semibold text-center py-2 px-2.5 ${isDark ? "text-slate-300" : "text-slate-600"}`}>ACTIONS</th>
                              </tr>
                            </thead>

                            {/* Spreadsheet Grid Rows */}
                            <tbody className="text-[11px] font-mono">
                              {filteredApps.map((app, index) => {
                                const rowNum = index + 1;
                                
                                // Local active cell styling helper
                                const getCellClass = (col: string, val: string) => {
                                  const isActive = activeCell?.row === index && activeCell?.col === col;
                                  return `border-r py-2.5 px-2.5 text-left truncate align-middle cursor-pointer transition-colors relative select-none max-w-[220px] ${
                                    isDark 
                                      ? "border-slate-800 hover:bg-slate-800/40" 
                                      : "border-slate-200 hover:bg-slate-100/50"
                                  } ${
                                    isActive 
                                      ? "outline-2 outline-emerald-500 outline-offset-[-2.5px] z-10 bg-emerald-500/10 dark:bg-emerald-500/15" 
                                      : ""
                                  }`;
                                };

                                return (
                                  <tr 
                                    key={app.id} 
                                    className={`border-b transition-all ${
                                      isDark 
                                        ? "border-slate-800 hover:bg-slate-900/40 odd:bg-slate-900/10 even:bg-slate-900/3" 
                                        : "border-slate-200 hover:bg-slate-50/40 odd:bg-white even:bg-slate-50/30"
                                    }`}
                                  >
                                    {/* Left Row Header Index Column */}
                                    <td className={`font-mono text-[9px] font-bold text-center py-2.5 select-none border-r ${
                                      isDark ? "border-slate-800 text-slate-500 bg-slate-950" : "border-slate-200 text-slate-400 bg-slate-150"
                                    }`}>
                                      {rowNum}
                                    </td>

                                    {/* A: ID */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "A" });
                                        setCellFocusValue(app.id);
                                      }}
                                      className={getCellClass("A", app.id)}
                                    >
                                      <span className="text-slate-400 text-[10px]">{app.id}</span>
                                    </td>

                                    {/* B: Candidate Name */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "B" });
                                        setCellFocusValue(app.fullName);
                                      }}
                                      className={`${getCellClass("B", app.fullName)} font-sans font-bold ${
                                        isDark ? "text-slate-100" : "text-slate-900"
                                      }`}
                                    >
                                      {app.fullName}
                                    </td>

                                    {/* C: Applied Position */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "C" });
                                        setCellFocusValue(app.selectedJobTitle || "N/A");
                                      }}
                                      className={`${getCellClass("C", app.selectedJobTitle || "N/A")} text-emerald-500 font-bold dark:text-emerald-400`}
                                    >
                                      {app.selectedJobTitle || "N/A"}
                                    </td>

                                    {/* D: Email */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "D" });
                                        setCellFocusValue(app.email);
                                      }}
                                      className={getCellClass("D", app.email)}
                                    >
                                      <span className="font-mono text-slate-400">{app.email}</span>
                                    </td>

                                    {/* E: Phone */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "E" });
                                        setCellFocusValue(app.phone);
                                      }}
                                      className={getCellClass("E", app.phone)}
                                    >
                                      <span className="font-mono text-slate-400">{app.phone}</span>
                                    </td>

                                    {/* F: Passport No */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "F" });
                                        setCellFocusValue(app.passportNo || "N/A");
                                      }}
                                      className={`${getCellClass("F", app.passportNo || "N/A")} font-bold text-slate-400`}
                                    >
                                      {app.passportNo || "N/A"}
                                    </td>

                                    {/* G: Date of Birth */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "G" });
                                        setCellFocusValue(app.dateOfBirth || "N/A");
                                      }}
                                      className={getCellClass("G", app.dateOfBirth || "N/A")}
                                    >
                                      {app.dateOfBirth || "N/A"}
                                    </td>

                                    {/* H: Permanent Address */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "H" });
                                        setCellFocusValue(app.permanentAddress || "N/A");
                                      }}
                                      className={getCellClass("H", app.permanentAddress || "N/A")}
                                    >
                                      {app.permanentAddress || "N/A"}
                                    </td>

                                    {/* I: Qualifications */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "I" });
                                        setCellFocusValue(app.academicQualification || "None");
                                      }}
                                      className={getCellClass("I", app.academicQualification || "None")}
                                    >
                                      {app.academicQualification || "Not Specified"}
                                    </td>

                                    {/* J: Experience Summary */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "J" });
                                        setCellFocusValue(app.experience || "None");
                                      }}
                                      className={getCellClass("J", app.experience || "None")}
                                    >
                                      {app.experience || "Not Specified"}
                                    </td>

                                    {/* K: Date Sourced */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "K" });
                                        setCellFocusValue(new Date(app.submittedAt).toLocaleString());
                                      }}
                                      className={`${getCellClass("K", new Date(app.submittedAt).toLocaleString())} text-center`}
                                    >
                                      {new Date(app.submittedAt).toLocaleDateString()}
                                    </td>

                                    {/* L: Combined Document Downloads Attachments (including Photo, PPT, CV) */}
                                    <td 
                                      onClick={() => {
                                        setActiveCell({ row: index, col: "L" });
                                        setCellFocusValue(`Photo: ${app.photoUrl || "None"}, Passport Doc: ${app.passportUrl || "None"}, CV Doc: ${app.cvUrl || "None"}`);
                                      }}
                                      className={`${getCellClass("L", "")} text-center`}
                                    >
                                      <div className="flex items-center justify-center gap-1.5">
                                        {/* Thumbnail Photo inline */}
                                        {app.photoUrl && (app.photoUrl.startsWith("/uploads/") || app.photoUrl.startsWith("/src/images/")) ? (
                                          <a 
                                            href={app.photoUrl} 
                                            target="_blank" 
                                            rel="noopener noreferrer" 
                                            className="w-5 h-5 rounded border border-slate-500/20 bg-slate-500/5 overflow-hidden shrink-0 group block"
                                            title="View Passport Photo"
                                            onClick={(e) => e.stopPropagation()}
                                          >
                                            <img src={app.photoUrl} alt={app.fullName} className="w-full h-full object-cover group-hover:scale-125 transition-transform" />
                                          </a>
                                        ) : app.photoUrl === "sent_to_email" ? (
                                          <span className="text-[9px] text-emerald-500 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded leading-none shrink-0" title="Emailed successfully">EMAILED</span>
                                        ) : (
                                          <span className="text-[9px] text-slate-500 dark:text-slate-600 font-mono">-</span>
                                        )}

                                        {app.passportUrl && (app.passportUrl.startsWith("/uploads/") || app.passportUrl.startsWith("/src/images/")) ? (
                                          <a 
                                            href={app.passportUrl} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-500/10 text-blue-500 hover:bg-blue-500 hover:text-white transition-all cursor-pointer flex items-center gap-0.5 shrink-0"
                                            title="View / Download Passport COPY"
                                          >
                                            <FileText className="w-2.5 h-2.5" />
                                            <span>PPT</span>
                                          </a>
                                        ) : app.passportUrl === "sent_to_email" ? (
                                          <span className="text-[9px] text-blue-500 font-bold bg-blue-500/10 px-1.5 py-0.5 rounded leading-none shrink-0" title="Emailed successfully">PPT (EMAIL)</span>
                                        ) : (
                                          <span className="text-[9px] text-slate-500 dark:text-slate-600 font-mono">-</span>
                                        )}
                                        {app.cvUrl && (app.cvUrl.startsWith("/uploads/") || app.cvUrl.startsWith("/src/images/")) ? (
                                          <a 
                                            href={app.cvUrl} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all cursor-pointer flex items-center gap-0.5 shrink-0"
                                            title="View / Download CV / Resume"
                                          >
                                            <FileText className="w-2.5 h-2.5" />
                                            <span>CV</span>
                                          </a>
                                        ) : app.cvUrl === "sent_to_email" ? (
                                          <span className="text-[9px] text-emerald-500 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded leading-none shrink-0" title="Emailed successfully">CV (EMAIL)</span>
                                        ) : (
                                          <span className="text-[9px] text-slate-550 dark:text-slate-600">-</span>
                                        )}
                                      </div>
                                    </td>

                                    {/* L: Interactive Rows Actions */}
                                    <td className="text-center py-2.5 px-2 align-middle">
                                      <div className="flex items-center justify-center gap-1.5">
                                        {/* Inspector Slide Over Trigger */}
                                        <button
                                          onClick={() => setSelectedCandidateForModal(app)}
                                          className={`p-1 rounded-md border transition-all cursor-pointer ${
                                            isDark 
                                              ? "bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800" 
                                              : "bg-slate-50 border-slate-205 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                          }`}
                                          title="View Complete Candidate Card Profile"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </button>

                                        {/* Row Deleter */}
                                        <button
                                          onClick={() => setDeleteConfirm({
                                            type: "application",
                                            id: app.id,
                                            title: `${app.fullName} - ${app.selectedJobTitle}`
                                          })}
                                          className="p-1 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-md transition-all cursor-pointer border border-transparent"
                                          title="Erase Application Record"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Candidate Details Inspector Drawer Modal Overlay */}
                    {selectedCandidateForModal && (
                      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
                        <div className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl p-6 md:p-8 relative ${
                          isDark ? "bg-slate-900 border-slate-800 text-slate-200" : "bg-white border-slate-150 text-slate-800"
                        }`}>
                          {/* Close button */}
                          <button
                            onClick={() => setSelectedCandidateForModal(null)}
                            className={`absolute top-4 right-4 p-2 rounded-xl transition-all cursor-pointer ${
                              isDark ? "hover:bg-slate-800 text-slate-400 hover:text-white" : "hover:bg-slate-100 text-slate-500 hover:text-slate-900"
                            }`}
                          >
                            <X className="w-5 h-5" />
                          </button>

                          <div className="flex flex-col md:flex-row gap-6">
                            {/* Left Side: Photo Column */}
                            <div className="flex flex-col items-center shrink-0">
                              <div className="w-28 h-28 rounded-2xl border overflow-hidden bg-slate-500/10 border-slate-300/20 flex items-center justify-center shadow-inner">
                                {selectedCandidateForModal.photoUrl && (selectedCandidateForModal.photoUrl.startsWith("/uploads/") || selectedCandidateForModal.photoUrl.startsWith("/src/images/")) ? (
                                  <img src={selectedCandidateForModal.photoUrl} alt={selectedCandidateForModal.fullName} className="w-full h-full object-cover" />
                                ) : selectedCandidateForModal.photoUrl === "sent_to_email" ? (
                                  <div className="flex flex-col items-center justify-center p-3 text-center">
                                    <Mail className="w-8 h-8 text-emerald-500 mb-1" />
                                    <span className="text-[9px] text-emerald-500 font-extrabold leading-tight">EMAILED</span>
                                  </div>
                                ) : (
                                  <Users className="w-12 h-12 text-slate-400" />
                                )}
                              </div>
                              {selectedCandidateForModal.photoUrl && (selectedCandidateForModal.photoUrl.startsWith("/uploads/") || selectedCandidateForModal.photoUrl.startsWith("/src/images/")) && (
                                <button
                                  onClick={async () => {
                                    const ext = selectedCandidateForModal.photoUrl.split(".").pop()?.split("?")[0] || "jpg";
                                    const nameStr = selectedCandidateForModal.fullName.replace(/\s+/g, "_");
                                    try {
                                      const res = await fetch(selectedCandidateForModal.photoUrl);
                                      const blob = await res.blob();
                                      const bUrl = window.URL.createObjectURL(blob);
                                      const link = document.createElement("a");
                                      link.href = bUrl;
                                      link.download = `${nameStr}_passport_photo.${ext}`;
                                      document.body.appendChild(link);
                                      link.click();
                                      document.body.removeChild(link);
                                      window.URL.revokeObjectURL(bUrl);
                                      notifySuccess("Downloaded image file successfully.");
                                    } catch (e) {
                                      window.open(selectedCandidateForModal.photoUrl, "_blank");
                                    }
                                  }}
                                  className="mt-3 w-full px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-xs"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Download Photo</span>
                                </button>
                              )}
                            </div>

                            {/* Right Side: Information Panel */}
                            <div className="flex-1 space-y-4">
                              <div>
                                <span className="text-[10px] text-rose-500 font-mono tracking-wider block uppercase font-bold">
                                  Applied Vacancy Record
                                </span>
                                <h3 className={`text-xl font-extrabold ${isDark ? "text-white" : "text-slate-900"}`}>
                                  {selectedCandidateForModal.fullName}
                                </h3>
                                <p className="text-xs text-slate-400 font-mono mt-0.5">
                                  Application ID: {selectedCandidateForModal.id} • Sourced On: {new Date(selectedCandidateForModal.submittedAt).toLocaleString()}
                                </p>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 border-t border-b border-dashed border-slate-500/10 py-4 text-xs">
                                <div className="min-w-0">
                                  <span className="text-[9px] text-slate-500 font-mono block uppercase tracking-wider mb-0.5">Email Address</span>
                                  <a href={`mailto:${selectedCandidateForModal.email}`} className="font-semibold text-rose-550 hover:underline break-all block">
                                    {selectedCandidateForModal.email}
                                  </a>
                                </div>
                                <div className="min-w-0">
                                  <span className="text-[9px] text-slate-500 font-mono block uppercase tracking-wider mb-0.5">Phone Number</span>
                                  <span className={`font-semibold break-all block ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                                    {selectedCandidateForModal.phone}
                                  </span>
                                </div>
                                <div className="min-w-0">
                                  <span className="text-[9px] text-slate-500 font-mono block uppercase tracking-wider mb-0.5">Passport ID Number</span>
                                  <span className="font-mono font-bold text-emerald-500 break-all block">
                                    {selectedCandidateForModal.passportNo || "N/A"}
                                  </span>
                                </div>
                                <div className="min-w-0">
                                  <span className="text-[9px] text-slate-500 font-mono block uppercase tracking-wider mb-0.5">Date of Birth</span>
                                  <span className={`font-semibold break-all block ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                                    {selectedCandidateForModal.dateOfBirth || "N/A"}
                                  </span>
                                </div>
                                <div className="sm:col-span-2 min-w-0">
                                  <span className="text-[9px] text-slate-500 font-mono block uppercase tracking-wider mb-0.5">Permanent Residence</span>
                                  <span className={`font-semibold break-words block ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                                    {selectedCandidateForModal.permanentAddress || "N/A"}
                                  </span>
                                </div>
                              </div>

                              {/* Qualifications & Message */}
                              <div className="space-y-3">
                                <div>
                                  <span className="text-[9px] text-slate-500 font-mono block uppercase">Academic Credentials / Qualifications</span>
                                  <p className={`p-3 rounded-lg border text-xs leading-relaxed ${
                                    isDark ? "bg-slate-950/40 border-slate-850" : "bg-slate-50 border-slate-150"
                                  }`}>
                                    {selectedCandidateForModal.academicQualification || "No academic qualification details specified."}
                                  </p>
                                </div>

                                <div>
                                  <span className="text-[9px] text-slate-500 font-mono block uppercase">Work Experience Summary / Cover Message</span>
                                  <p className={`p-3 rounded-lg border text-xs leading-relaxed max-h-36 overflow-y-auto ${
                                    isDark ? "bg-slate-950/40 border-slate-850" : "bg-slate-50 border-slate-150"
                                  }`}>
                                    {selectedCandidateForModal.experience || "No experience summary or cover letter provided."}
                                  </p>
                                </div>
                              </div>

                              {/* Document Downloads */}
                              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-500/10">
                                {selectedCandidateForModal.passportUrl && (selectedCandidateForModal.passportUrl.startsWith("/uploads/") || selectedCandidateForModal.passportUrl.startsWith("/src/images/")) && (
                                  <a 
                                    href={selectedCandidateForModal.passportUrl} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-all bg-blue-500 text-white border-transparent hover:bg-blue-600 cursor-pointer shadow-2xs"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>Download Passport copy</span>
                                  </a>
                                )}
                                {selectedCandidateForModal.passportUrl === "sent_to_email" && (
                                  <span className="px-3 py-1.5 rounded-lg border border-dashed border-emerald-500/30 bg-emerald-500/5 text-emerald-500 text-xs font-bold flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5" />
                                    <span>Passport sent to Admin Email</span>
                                  </span>
                                )}
                                {selectedCandidateForModal.cvUrl && (selectedCandidateForModal.cvUrl.startsWith("/uploads/") || selectedCandidateForModal.cvUrl.startsWith("/src/images/")) && (
                                  <a 
                                    href={selectedCandidateForModal.cvUrl} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-all bg-emerald-600 text-white border-transparent hover:bg-emerald-700 cursor-pointer shadow-2xs"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>Download CV / Resume</span>
                                  </a>
                                )}
                                {selectedCandidateForModal.cvUrl === "sent_to_email" && (
                                  <span className="px-3 py-1.5 rounded-lg border border-dashed border-emerald-500/30 bg-emerald-500/5 text-emerald-500 text-xs font-bold flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5" />
                                    <span>CV / Resume sent to Admin Email</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}


                  </div>
                );
              })()
            ) : !editingDemand ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center bg-slate-500/5 p-4 rounded-xl">
                  <span className={`text-xs font-bold ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                    Managing {localVacancies.length} recorded vacancies
                  </span>
                  <button
                    onClick={() => setEditingDemand({})}
                    className="px-4 py-2 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Deploy New Demand</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {localVacancies.map((vac, index) => {
                    const isDragging = draggedVacancyIndex === index;
                    const matchingApps = applications.filter(app => {
                      if (app.selectedJobTitle === vac.title) return true;
                      if (vac.subJobs && Array.isArray(vac.subJobs)) {
                        return vac.subJobs.some((sub: any) => sub.jobTitle === app.selectedJobTitle);
                      }
                      return false;
                    });
                    return (
                      <div key={vac.id} className="space-y-2">
                        {/* Draggable Header Card */}
                        <div 
                          draggable={true}
                          onDragStart={(e) => handleVacancyDragStart(e, index)}
                          onDragOver={(e) => handleVacancyDragOver(e, index)}
                          onDragEnd={handleVacancyDragEnd}
                          className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all cursor-grab active:cursor-grabbing select-none ${
                            isDragging
                              ? isDark
                                ? "bg-slate-900/60 border-dashed border-red-500/50 scale-[0.98] opacity-50"
                                : "bg-slate-50 border-dashed border-red-500/50 scale-[0.98] opacity-50"
                              : isDark
                                ? "bg-slate-900/20 border-slate-900 hover:bg-slate-905 hover:border-slate-800"
                                : "bg-white border-slate-150 shadow-xs hover:bg-slate-50 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-start gap-3 flex-1 w-full min-w-0">
                            {/* Drag handle */}
                            <div className={`p-1 mt-1 rounded cursor-grab ${isDark ? "text-slate-600 hover:text-slate-400" : "text-slate-300 hover:text-slate-500"}`}>
                              <GripVertical className="w-4 h-4 shrink-0" />
                            </div>

                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${vac.active ? "bg-emerald-500/10 text-emerald-400" : "bg-slate-500/10 text-slate-400"}`}>
                                  {vac.active ? "LIVEVACANCY" : "ARCHIVED"}
                                </span>
                                {vac.demandLetterUrl ? (
                                  <span className="text-[9px] font-mono font-black uppercase text-cyan-500 bg-cyan-500/10 px-1.5 py-0.5 rounded flex items-center gap-1 leading-none shrink-0 border border-cyan-500/15">
                                    <Image className="w-2.5 h-2.5" />
                                    Demand Image
                                  </span>
                                ) : (
                                  <span className="text-[9px] font-mono text-slate-400 bg-slate-500/5 px-1.5 py-0.5 rounded leading-none shrink-0 border border-slate-500/10">
                                    No image
                                  </span>
                                )}
                                <h4 className={`text-xs font-bold leading-none ${isDark ? "text-white" : "text-slate-900"}`}>
                                  {vac.title}
                                </h4>
                              </div>
                              <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                                {vac.companyName} • {vac.location} | Salary: {vac.salary}
                              </p>
                              
                              {/* Received Applications Badge / Open Full Page Link */}
                              <div className="pt-1 flex items-center gap-2" onDragStart={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                                {matchingApps.length > 0 ? (
                                  <button
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setViewingVacancyAppsId(vac.id);
                                    }}
                                    className={`px-3 py-1 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1.5 cursor-pointer bg-cyan-500/10 border-cyan-500/20 text-cyan-500 hover:bg-cyan-500/20`}
                                  >
                                    <Inbox className="w-3.5 h-3.5" />
                                    <span>Received Applications ({matchingApps.length})</span>
                                    <span className="text-[8px] opacity-75">→ View Full Page</span>
                                  </button>
                                ) : (
                                  <span className={`px-2.5 py-1 rounded-lg text-[9px] font-mono border ${
                                    isDark ? "bg-slate-800/40 border-slate-800/60 text-slate-500" : "bg-slate-100 border-slate-200 text-slate-500"
                                  }`}>
                                    No applications received
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto justify-end border-t border-dashed border-slate-200 dark:border-slate-850 pt-3 sm:pt-0 sm:border-0" onDragStart={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => setEditingDemand(vac)}
                              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                                isDark ? "border-slate-800 text-slate-300 hover:bg-slate-850" : "border-slate-250 text-slate-700 hover:bg-slate-100"
                              }`}
                              title="Edit Vacancy Card"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirm({ type: "demand", id: vac.id, title: vac.title })}
                              className={`p-2 rounded-lg border border-red-500/20 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer`}
                              title="Exterminate Demand"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className={`p-6 rounded-2xl border space-y-6 ${isDark ? "bg-slate-900/40 border-slate-800/80" : "bg-slate-50/50 border-slate-205"}`}>
                <h4 className={`text-sm font-bold uppercase tracking-wider ${isDark ? "text-white" : "text-slate-900"}`}>
                  {editingDemand.id ? "Edit Real-time Vacancy" : "Create New Recruitment Demand"}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Vacancy Title *</label>
                    <input
                      type="text"
                      value={editingDemand.title || ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, title: e.target.value })}
                      placeholder="e.g., HVAC Technician / Heavy Equipment Operator"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white placeholder-slate-600 focus:border-cyan-400" : "bg-white border-slate-250 text-slate-900 placeholder-slate-400 focus:border-[#0073aa]"}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Employing Corporate Brand *</label>
                    <input
                      type="text"
                      value={editingDemand.companyName || ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, companyName: e.target.value })}
                      placeholder="e.g., Emrill Services LLC"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Destination Country & City</label>
                    <input
                      type="text"
                      value={editingDemand.location || ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, location: e.target.value })}
                      placeholder="e.g., Dubai, United Arab Emirates (UAE)"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Government License Code (LT. No)</label>
                    <input
                      type="text"
                      value={editingDemand.recruitmentQuotaCode || ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, recruitmentQuotaCode: e.target.value })}
                      placeholder="e.g., LT. No. 317722"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Min Age Limit</label>
                    <input
                      type="number"
                      value={editingDemand.ageMin ?? ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, ageMin: e.target.value !== "" ? Number(e.target.value) : undefined })}
                      placeholder="e.g., 18"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Max Age Limit</label>
                    <input
                      type="number"
                      value={editingDemand.ageMax ?? ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, ageMax: e.target.value !== "" ? Number(e.target.value) : undefined })}
                      placeholder="e.g., 45"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"}`}
                    />
                  </div>
                  {/* Specific Job Positions (Sub-Jobs) placed directly here instead of Positions & Monthly Salary fields */}
                  <div className="md:col-span-2 border-y border-slate-500/10 py-4 my-2 space-y-3">
                    <div className="flex items-center justify-between">
                      <h5 className={`text-xs font-mono font-black uppercase tracking-wider ${isDark ? "text-slate-300" : "text-slate-800"}`}>
                        Specific Job Positions (Sub-Jobs) *
                      </h5>
                      <button
                        type="button"
                        onClick={() => {
                          const currentSubJobs = editingDemand.subJobs || [];
                          setEditingDemand({
                            ...editingDemand,
                            subJobs: [
                              ...currentSubJobs,
                              {
                                id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                                jobTitle: "",
                                salary: "",
                                positionsMale: 0,
                                positionsFemale: 0
                              }
                            ]
                          });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-[10px] font-bold transition-all active:scale-95 flex items-center gap-1 cursor-pointer"
                      >
                        <span>+ Add Job Title</span>
                      </button>
                    </div>
                    
                    <p className="text-[10px] text-slate-450 italic">
                      * Add multiple specific jobs inside this vacancy demand. Each sub-job must have its own custom job title, salary and required number of positions. Visitors will select from a dropdown list while submitting the form.
                    </p>

                    <div className="space-y-3 pt-2">
                      {(!editingDemand.subJobs || editingDemand.subJobs.length === 0) ? (
                        <div className={`p-4 border border-dashed rounded-xl text-center text-[11px] ${isDark ? "border-slate-800 text-slate-500" : "border-slate-205 text-slate-400"}`}>
                          No specific Job Titles added yet. Add at least one if this vacancy comprises multiple roles.
                        </div>
                      ) : (
                        editingDemand.subJobs.map((sub, idx) => (
                          <div key={sub.id} className={`p-4 rounded-xl border grid grid-cols-1 md:grid-cols-12 gap-3 items-end relative ${isDark ? "bg-slate-950/40 border-slate-800/60" : "bg-slate-100/50 border-slate-205"}`}>
                            <div className="md:col-span-4 space-y-1">
                              <label className={`text-[9px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-600"}`}>Job Title *</label>
                              <input
                                type="text"
                                required
                                value={sub.jobTitle}
                                onChange={(e) => {
                                  const updated = [...(editingDemand.subJobs || [])];
                                  updated[idx] = { ...updated[idx], jobTitle: e.target.value };
                                  setEditingDemand({ ...editingDemand, subJobs: updated });
                                }}
                                placeholder="e.g. Electrician"
                                className={`w-full p-2 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                              />
                            </div>

                            <div className="md:col-span-3 space-y-1">
                              <label className={`text-[9px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-600"}`}>Salary Rate *</label>
                              <input
                                type="text"
                                required
                                value={sub.salary}
                                onChange={(e) => {
                                  const updated = [...(editingDemand.subJobs || [])];
                                  updated[idx] = { ...updated[idx], salary: e.target.value };
                                  setEditingDemand({ ...editingDemand, subJobs: updated });
                                }}
                                placeholder="e.g. AED 1200 / QR 1400 / RM 1500 / €800"
                                className={`w-full p-2 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                              />
                            </div>

                            <div className="md:col-span-2 space-y-1">
                              <label className={`text-[9px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-600"}`}>Positions (M)</label>
                              <input
                                type="number"
                                value={sub.positionsMale}
                                onChange={(e) => {
                                  const updated = [...(editingDemand.subJobs || [])];
                                  updated[idx] = { ...updated[idx], positionsMale: Number(e.target.value) };
                                  setEditingDemand({ ...editingDemand, subJobs: updated });
                                }}
                                placeholder="0"
                                className={`w-full p-2 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                              />
                            </div>

                            <div className="md:col-span-2 space-y-1">
                              <label className={`text-[9px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-600"}`}>Positions (F)</label>
                              <input
                                type="number"
                                value={sub.positionsFemale}
                                onChange={(e) => {
                                  const updated = [...(editingDemand.subJobs || [])];
                                  updated[idx] = { ...updated[idx], positionsFemale: Number(e.target.value) };
                                  setEditingDemand({ ...editingDemand, subJobs: updated });
                                }}
                                placeholder="0"
                                className={`w-full p-2 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                              />
                            </div>

                            <div className="md:col-span-1 flex justify-center pb-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = (editingDemand.subJobs || []).filter((_, sIdx) => sIdx !== idx);
                                  setEditingDemand({ ...editingDemand, subJobs: updated });
                                }}
                                className={`p-2 rounded-lg border transition-all cursor-pointer ${
                                  isDark 
                                    ? "border-slate-800 text-slate-400 hover:text-red-400 hover:bg-slate-900" 
                                    : "border-slate-205 text-slate-400 hover:text-red-600 hover:bg-slate-100"
                                }`}
                                title="Remove Job Title"
                              >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Food / Catering Allowance</label>
                    <input
                      type="text"
                      value={editingDemand.foodAllowance || ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, foodAllowance: e.target.value })}
                      placeholder="e.g., Provided free / Equivalent monthly allowance"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"}`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Contract Duration</label>
                      <input
                        type="text"
                        value={editingDemand.duration || ""}
                        onChange={(e) => setEditingDemand({ ...editingDemand, duration: e.target.value })}
                        placeholder="e.g., 2 Years"
                        className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white font-bold" : "bg-white border-slate-250 text-slate-900 font-bold"}`}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Working Days / Week</label>
                      <input
                        type="number"
                        value={editingDemand.workingDays ?? ""}
                        onChange={(e) => setEditingDemand({ ...editingDemand, workingDays: Number(e.target.value) })}
                        placeholder="e.g., 6"
                        className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white font-bold" : "bg-white border-slate-250 text-slate-900 font-bold"}`}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Working Hours / Day</label>
                    <input
                      type="text"
                      value={editingDemand.workingHours || ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, workingHours: e.target.value })}
                      placeholder="e.g., 8 Hours / Day"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"}`}
                    />
                  </div>

                  {/* Demand Letter Attachment Section (Must be image file) */}
                  <div className="space-y-1.5 md:col-span-2 border-t border-dashed border-slate-500/10 pt-4">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"} block mb-1`}>
                      Demand Letter Attachment (Must be an image file)
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                      <div className="md:col-span-8">
                        <div 
                          className={`relative border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                            isDark 
                              ? "border-slate-800 hover:border-cyan-500 bg-slate-950/40" 
                              : "border-slate-250 hover:border-[#0073aa] bg-slate-50"
                          }`}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            const file = e.dataTransfer.files?.[0];
                            if (file) {
                              if (!file.type.startsWith("image/")) {
                                notifyError("Only image files are permitted as demand letter attachments.");
                                return;
                              }
                              handleImageUpload(
                                file, 
                                "demand", 
                                (p) => setEditingDemand({ ...editingDemand, demandLetterUrl: p }),
                                editingDemand.demandLetterUrl
                              );
                            }
                          }}
                          onClick={() => document.getElementById("demand-letter-input")?.click()}
                        >
                          <input
                            type="file"
                            id="demand-letter-input"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                if (!file.type.startsWith("image/")) {
                                  notifyError("Only image files are permitted as demand letter attachments.");
                                  return;
                                }
                                handleImageUpload(
                                  file, 
                                  "demand", 
                                  (p) => setEditingDemand({ ...editingDemand, demandLetterUrl: p }),
                                  editingDemand.demandLetterUrl
                                );
                              }
                            }}
                          />
                          <div className="flex flex-col items-center justify-center space-y-1.5">
                            <Upload className="w-6 h-6 text-cyan-500" />
                            <span className={`text-[11px] font-bold ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                              Drag & Drop Demand Letter image or <span className="text-cyan-500 underline">Browse</span>
                            </span>
                            <span className="text-[9px] text-slate-400">
                              PNG, JPG, JPEG, WEBP etc. (Must be image format)
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="md:col-span-4 flex flex-col items-center justify-center">
                        {editingDemand.demandLetterUrl ? (
                          <div className="relative group rounded-xl overflow-hidden border border-slate-500/10">
                            <img 
                              referrerPolicy="no-referrer"
                              src={editingDemand.demandLetterUrl} 
                              alt="Demand Letter preview" 
                              className="w-full max-h-24 object-contain rounded-xl"
                            />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingDemand({ ...editingDemand, demandLetterUrl: "" });
                                }}
                                className="p-1 rounded-md bg-red-600 text-white hover:bg-red-700 transition-colors cursor-pointer"
                                title="Remove Attachment"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className={`w-full py-6 rounded-xl border border-dashed flex flex-col items-center justify-center text-center ${
                            isDark ? "bg-slate-900/10 border-slate-800" : "bg-slate-50/20 border-slate-205"
                          }`}>
                            <Image className="w-5 h-5 text-slate-400 mb-1" />
                            <span className="text-[10px] text-slate-400 italic">No image attached</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Required Documents list (Comma separated) */}
                  <div className="space-y-1.5 md:col-span-2 pt-2">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Required Documents (Comma Separated)
                    </label>
                    <input
                      type="text"
                      value={requiredDocsInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        setRequiredDocsInput(val);
                        const parsed = val.split(",").map(s => s.trim()).filter(Boolean);
                        setEditingDemand({ ...editingDemand, requiredDocuments: parsed });
                      }}
                      placeholder="e.g., Passport, Bio Profile, Academic Certificate, Experience Letter"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"}`}
                    />
                    <p className="text-[9px] text-slate-450 italic">* Separate multiple documents with commas. These will be required during candidate sign-up.</p>
                  </div>

                  {/* Terms and Conditions */}
                  <div className="space-y-1.5 md:col-span-2 pt-2">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Terms & Conditions / Contractual Clauses
                    </label>
                    <textarea
                      rows={3}
                      value={editingDemand.termsAndConditions || ""}
                      onChange={(e) => setEditingDemand({ ...editingDemand, termsAndConditions: e.target.value })}
                      placeholder="e.g., Age limit: 21-40, Food allowance is provided separately, Contract duration is 2 years renewable, Standard health insurance..."
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none resize-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"}`}
                    />
                    <p className="text-[9px] text-slate-450 italic">* List any specific terms, rules, age limitations, or standard legal conditions for this placement.</p>
                  </div>

                  <div className="flex items-center gap-2 pt-6">
                    <input
                      type="checkbox"
                      id="vac-active-chk"
                      checked={editingDemand.active !== false}
                      onChange={(e) => setEditingDemand({ ...editingDemand, active: e.target.checked })}
                      className="w-4.5 h-4.5 accent-cyan-400 rounded cursor-pointer"
                    />
                    <label htmlFor="vac-active-chk" className={`text-xs font-bold leading-none cursor-pointer ${isDark ? "text-slate-300" : "text-slate-800"}`}>
                      Actively Recruit (Mark vacancy as green on CMS pages)
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-3 border-t pt-4 border-slate-500/10">
                  <button
                    onClick={saveDemand}
                    disabled={isSaving}
                    className={`px-5 py-2.5 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md transition-all duration-300 ${
                      buttonSuccess["demands"] 
                        ? "bg-emerald-600 hover:bg-emerald-700" 
                        : "bg-[#e31e24] hover:bg-red-600"
                    }`}
                  >
                    {buttonSuccess["demands"] ? (
                      <motion.div 
                        initial={{ scale: 0.5, opacity: 0 }} 
                        animate={{ scale: 1, opacity: 1 }} 
                        className="flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>Success !</span>
                      </motion.div>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>{isSaving ? "Saving Vacancy Logs..." : "Commit Demand"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================= */}
        {/* TAB 2: GENERAL NOTICES & REGULATIONS */}
        {/* ======================================= */}
        {activeTab === "notices" && (
          <div className="space-y-6">
            {!editingNotice ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center bg-slate-500/5 p-4 rounded-xl">
                  <span className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                    Managing {(cmsData.notices || []).length} dynamic legal warnings & notices
                  </span>
                  <button
                    onClick={() => setEditingNotice({})}
                    className="px-4 py-2 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Publish Official Notice</span>
                  </button>
                </div>

                {/* Search & Date Filter Panel */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <div className="sm:col-span-8 relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search notices by headline, description, tag..."
                      value={noticeSearch}
                      onChange={(e) => {
                        setNoticeSearch(e.target.value);
                        setNoticePage(1);
                      }}
                      className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus:border-[#e31e24]" 
                          : "bg-white border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                      }`}
                    />
                    {noticeSearch && (
                      <button
                        onClick={() => {
                          setNoticeSearch("");
                          setNoticePage(1);
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-500/10 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="sm:col-span-4 relative">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    <input
                      type="date"
                      value={noticeDateFilter}
                      onChange={(e) => {
                        setNoticeDateFilter(e.target.value);
                        setNoticePage(1);
                      }}
                      className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus:border-[#e31e24] [color-scheme:dark]" 
                          : "bg-white border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                      }`}
                    />
                    {noticeDateFilter && (
                      <button
                        onClick={() => {
                          setNoticeDateFilter("");
                          setNoticePage(1);
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-500/10 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {filteredNotices.length > 0 ? (
                  <div className="grid grid-cols-1 gap-3">
                    {paginatedNotices.map((notice) => (
                      <div 
                        key={notice.id} 
                        className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all ${
                          isDark ? "bg-slate-900/20 border-slate-900 hover:bg-slate-905" : "bg-white border-slate-150 shadow-xs hover:bg-slate-50"
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 uppercase tracking-wider">
                              {notice.tag}
                            </span>
                            {notice.date && (
                              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${isDark ? "bg-slate-850 text-slate-400" : "bg-slate-100 text-slate-500"}`}>
                                {notice.date}
                              </span>
                            )}
                            <h4 className={`text-xs font-bold leading-none ${isDark ? "text-white" : "text-slate-900"}`}>
                              {notice.title}
                            </h4>
                          </div>
                          <p className={`text-[11px] line-clamp-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                            {notice.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => setEditingNotice(notice)}
                            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                              isDark ? "border-slate-800 text-slate-300 hover:bg-slate-800" : "border-slate-250 text-slate-700 hover:bg-slate-100"
                            }`}
                            title="Edit notice detail mapping"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm({ type: "notice", id: notice.id, title: notice.title })}
                            className="p-2 rounded-lg border border-red-500/20 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                            title="Exterminate Notice"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={`p-12 text-center rounded-2xl border ${
                    isDark ? "bg-slate-900/10 border-slate-900" : "bg-slate-50 border-slate-150"
                  }`}>
                    <Info className="w-8 h-8 text-[#e31e24] mx-auto opacity-70 mb-3" />
                    <h5 className={`text-xs font-mono font-extrabold uppercase tracking-wide mb-1 ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                      No matching notices found
                    </h5>
                    <p className={`text-[11px] ${isDark ? "text-slate-500" : "text-slate-600"}`}>
                      Try refining your search query or date filter selection, or clear them to view all notices.
                    </p>
                    <button
                      onClick={() => {
                        setNoticeSearch("");
                        setNoticeDateFilter("");
                        setNoticePage(1);
                      }}
                      className="mt-4 px-4 py-2 bg-[#e31e24] hover:bg-red-600 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm"
                    >
                      Clear All Filters
                    </button>
                  </div>
                )}

                {/* Pagination Controls Footer */}
                {filteredNotices.length > 0 && (
                  <div className={`flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl border mt-4 ${
                    isDark ? "bg-slate-950/40 border-slate-900/60" : "bg-slate-50/50 border-slate-150"
                  }`}>
                    <span className={`text-[11px] font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      Showing <span className="font-extrabold">{startNoticeIndex + 1}</span> to{" "}
                      <span className="font-extrabold">
                        {Math.min(startNoticeIndex + noticesPerPage, filteredNotices.length)}
                      </span>{" "}
                      of <span className="font-extrabold">{filteredNotices.length}</span> notices
                      {(noticeSearch || noticeDateFilter) && " (filtered)"}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        disabled={currentNoticePage === 1}
                        onClick={() => setNoticePage(prev => Math.max(prev - 1, 1))}
                        className={`px-3 py-2 rounded-lg border text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                          currentNoticePage === 1
                            ? "opacity-40 cursor-not-allowed border-slate-200/10 text-slate-400"
                            : isDark
                              ? "border-slate-800 text-slate-200 hover:bg-slate-900 hover:border-slate-700"
                              : "border-slate-205 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>

                      <div className={`text-xs font-mono px-3 py-1.5 rounded-lg border font-extrabold ${
                        isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                      }`}>
                        Page {currentNoticePage} of {totalNoticePages}
                      </div>

                      <button
                        disabled={currentNoticePage === totalNoticePages}
                        onClick={() => setNoticePage(prev => Math.min(prev + 1, totalNoticePages))}
                        className={`px-3 py-2 rounded-lg border text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                          currentNoticePage === totalNoticePages
                            ? "opacity-40 cursor-not-allowed border-slate-200/10 text-slate-400"
                            : isDark
                              ? "border-slate-800 text-slate-200 hover:bg-slate-900 hover:border-slate-700"
                              : "border-slate-205 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className={`p-6 rounded-2xl border space-y-6 ${isDark ? "bg-slate-900/40 border-slate-800/80" : "bg-slate-50/50 border-slate-205"}`}>
                <h4 className={`text-sm font-bold uppercase tracking-wider ${isDark ? "text-white" : "text-slate-900"}`}>
                  {editingNotice.id ? "Edit Notice" : "Create Notice"}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5 md:col-span-2">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Headline *</label>
                    <input
                      type="text"
                      value={editingNotice.title || ""}
                      onChange={(e) => setEditingNotice({ ...editingNotice, title: e.target.value })}
                      placeholder="e.g. Mandatory Orientation or Strict Biometric updates"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Description *</label>
                    <textarea
                      rows={4}
                      value={editingNotice.description || ""}
                      onChange={(e) => setEditingNotice({ ...editingNotice, description: e.target.value })}
                      placeholder="Provide thorough detail for candidates and employers..."
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Regulatory Category / Tag</label>
                    <select
                      value={editingNotice.tag || "Compliance"}
                      onChange={(e) => setEditingNotice({ ...editingNotice, tag: e.target.value })}
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                    >
                      {["Security", "Health", "Legal", "Compliance", "Verification", "Audit", "Logistics", "Standards", "Excellence"].map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-705"}`}>Date of publish state</label>
                    <input
                      type="date"
                      value={editingNotice.date || new Date().toISOString().split("T")[0]}
                      onChange={(e) => setEditingNotice({ ...editingNotice, date: e.target.value })}
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Optional Notice Banner / Attachment Image</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleImageUpload(
                              file, 
                              "notice", 
                              (p) => setEditingNotice({ ...editingNotice, imageUrl: p }),
                              editingNotice.imageUrl
                            );
                          }
                        }}
                        className="hidden"
                        id="notice-banner-input"
                      />
                      <label
                        htmlFor="notice-banner-input"
                        className={`px-4 py-2.5 border rounded-lg hover:bg-slate-500/5 cursor-pointer text-xs font-bold flex items-center gap-1.5 transition-colors ${
                          isDark ? "border-slate-800 text-slate-300" : "border-slate-250 text-slate-700"
                        }`}
                      >
                        <Upload className="w-4 h-4 text-emerald-500" />
                        <span>Upload Banner Image</span>
                      </label>
                      {editingNotice.imageUrl && (
                        <div className="flex items-center gap-2">
                          <img src={editingNotice.imageUrl} alt="Notice Preview" className="w-10 h-10 object-cover rounded-lg border border-slate-500/20" />
                          <button
                            type="button"
                            onClick={() => {
                              const url = editingNotice.imageUrl;
                              if (url) {
                                if (tempFiles.includes(url)) {
                                  discardTempFiles([url]);
                                  setTempFiles(prev => prev.filter(p => p !== url));
                                }
                              }
                              setEditingNotice({ ...editingNotice, imageUrl: "" });
                            }}
                            className="px-2 py-1 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 border-t pt-4 border-slate-500/10">
                  <button
                    onClick={saveNotice}
                    disabled={isSaving}
                    className={`px-5 py-2.5 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md transition-all duration-300 ${
                      buttonSuccess["notices"] 
                        ? "bg-emerald-600 hover:bg-emerald-700" 
                        : "bg-[#e31e24] hover:bg-red-650"
                    }`}
                  >
                    {buttonSuccess["notices"] ? (
                      <motion.div 
                        initial={{ scale: 0.5, opacity: 0 }} 
                        animate={{ scale: 1, opacity: 1 }} 
                        className="flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>Success !</span>
                      </motion.div>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>{isSaving ? "Publishing on disk..." : "Commit Notice"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================= */}
        {/* TAB 3: SITE SETUP & DYNAMIC SITE TEXTS */}
        {/* ======================================= */}
        {activeTab === "site-setup" && (
          <div className="space-y-6">
            {/* Module Selector Panel */}
            <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-900" : "bg-white border-slate-150 shadow-xs"} flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-20`}>
              <div className="space-y-1">
                <h3 className={`text-xs font-mono uppercase tracking-wider font-extrabold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#e31e24]" />
                  <span>Content Module Selector</span>
                </h3>
                <p className="text-[10px] text-slate-400">Choose a site content module from the list below to manage and edit its layout/details.</p>
              </div>
              
              <div className="relative w-full md:w-auto md:min-w-[320px]">
                {/* Backdrop to close dropdown on outside clicks */}
                {isSetupDropdownOpen && (
                  <div 
                    className="fixed inset-0 z-35" 
                    onClick={() => setIsSetupDropdownOpen(false)}
                  />
                )}

                <button
                  type="button"
                  onClick={() => setIsSetupDropdownOpen(!isSetupDropdownOpen)}
                  className={`w-full p-3 rounded-xl border text-xs font-extrabold flex items-center justify-between gap-3 cursor-pointer shadow-sm relative z-40 transition-all duration-300 ${
                    isDark 
                      ? "bg-slate-950 border-slate-800 text-white hover:border-slate-700" 
                      : "bg-slate-50 border-slate-205 text-slate-900 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {(() => {
                      const iconsMap: { [key: string]: any } = {
                        affiliates: Handshake,
                        specializations: Briefcase,
                        benchmark: BarChart3,
                        procedures: ClipboardList,
                        "partner-us": Sparkles,
                        "privacy-policy": ShieldAlert,
                        "terms-conditions": Scale,
                        csr: Heart,
                        "services-workflow": GitMerge,
                        "office-hours": Clock,
                        branches: MapPin,
                        "mobile-apps": Smartphone
                      };
                      const SelectedIcon = iconsMap[selectedSiteSetupSection] || Sliders;
                      const labelsMap: { [key: string]: string } = {
                        affiliates: "Global Affiliates & Partners",
                        specializations: "Occupational Specializations",
                        benchmark: "Ethical Sourcing Benchmarks",
                        procedures: "Standard Sourcing Procedures",
                        "partner-us": "Value Propositions (USPs)",
                        "privacy-policy": "Legal Privacy Policy",
                        "terms-conditions": "Terms of Service Agreement",
                        csr: "CSR & Social Impact Initiatives",
                        "services-workflow": "Operational Deployment Workflow",
                        "office-hours": "Business Hours Schedule",
                        branches: "Regional Branch Directory",
                        "mobile-apps": "Mobile Application Manager"
                      };
                      const passwordRequiredMap: { [key: string]: boolean } = {
                        affiliates: false,
                        specializations: true,
                        benchmark: true,
                        procedures: true,
                        "partner-us": true,
                        "privacy-policy": true,
                        "terms-conditions": true,
                        csr: true,
                        "services-workflow": true,
                        "office-hours": true,
                        branches: false,
                        "mobile-apps": true
                      };
                      return (
                        <>
                          <SelectedIcon className="w-4 h-4 text-[#e31e24] shrink-0" />
                          <span>{labelsMap[selectedSiteSetupSection]}</span>
                          {passwordRequiredMap[selectedSiteSetupSection] && (
                            <Lock className="w-3 h-3 text-amber-500 shrink-0" />
                          )}
                        </>
                      );
                    })()}
                  </div>
                  <Sliders className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>

                {isSetupDropdownOpen && (
                  <div className={`absolute right-0 left-0 mt-2 rounded-2xl border shadow-xl z-50 overflow-hidden py-1 max-h-[350px] overflow-y-auto ${
                    isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-150"
                  }`}>
                    {[
                      { id: "affiliates", label: "Global Affiliates & Partners", icon: Handshake, requiresPassword: false },
                      { id: "branches", label: "Regional Branch Directory", icon: MapPin, requiresPassword: false },
                      { id: "mobile-apps", label: "Mobile Application Manager", icon: Smartphone, requiresPassword: true },
                      { id: "specializations", label: "Occupational Specializations", icon: Briefcase, requiresPassword: true },
                      { id: "benchmark", label: "Ethical Sourcing Benchmarks", icon: BarChart3, requiresPassword: true },
                      { id: "procedures", label: "Standard Sourcing Procedures", icon: ClipboardList, requiresPassword: true },
                      { id: "partner-us", label: "Value Propositions (USPs)", icon: Sparkles, requiresPassword: true },
                      { id: "privacy-policy", label: "Legal Privacy Policy", icon: ShieldAlert, requiresPassword: true },
                      { id: "terms-conditions", label: "Terms of Service Agreement", icon: Scale, requiresPassword: true },
                      { id: "csr", label: "CSR & Social Impact Initiatives", icon: Heart, requiresPassword: true },
                      { id: "services-workflow", label: "Operational Deployment Workflow", icon: GitMerge, requiresPassword: true },
                      { id: "office-hours", label: "Business Hours Schedule", icon: Clock, requiresPassword: true }
                    ].map((sec) => {
                      const ItemIcon = sec.icon;
                      const isSelected = selectedSiteSetupSection === sec.id;
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => {
                            setSelectedSiteSetupSection(sec.id as any);
                            setIsSetupDropdownOpen(false);
                          }}
                          className={`w-full px-4 py-2.5 text-xs font-bold flex items-center justify-between transition-colors text-left cursor-pointer ${
                            isSelected 
                              ? isDark 
                                ? "bg-[#e31e24]/10 text-[#e31e24]" 
                                : "bg-[#e31e24]/5 text-[#e31e24]"
                              : isDark
                                ? "text-slate-300 hover:bg-slate-900 hover:text-white"
                                : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <ItemIcon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-[#e31e24]" : "text-slate-400"}`} />
                            <span>{sec.label}</span>
                          </div>
                          {sec.requiresPassword && (
                            <Lock className="w-3 h-3 text-amber-500 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 1. GLOBAL AFFILIATES */}
            {selectedSiteSetupSection === "affiliates" && (
              <div className="space-y-6">
                {!editingPartner ? (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center bg-slate-500/5 p-4 rounded-xl">
                      <span className={`text-xs font-bold ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                        Managing {localClients.length} registered international affiliates (Drag cards to re-order)
                      </span>
                      <button
                        onClick={() => setEditingPartner({})}
                        className="px-4 py-2 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Partner</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {localClients.map((cli, index) => {
                        const isDragging = draggedPartnerIndex === index;
                        return (
                          <div 
                            key={cli.id} 
                            draggable={true}
                            onDragStart={(e) => handlePartnerDragStart(e, index)}
                            onDragOver={(e) => handlePartnerDragOver(e, index)}
                            onDragEnd={handlePartnerDragEnd}
                            className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all cursor-grab active:cursor-grabbing select-none ${
                              isDragging 
                                ? "opacity-40 scale-[0.98] border-dashed border-[#e31e24] bg-slate-500/5" 
                                : isDark 
                                  ? "bg-slate-900/20 border-slate-905 hover:bg-slate-900/40 hover:border-slate-800" 
                                  : "bg-white border-slate-150 shadow-xs hover:bg-slate-50 hover:border-slate-300"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`p-1 rounded cursor-grab ${isDark ? "text-slate-600 hover:text-slate-400" : "text-slate-300 hover:text-slate-500"}`}>
                                <GripVertical className="w-4 h-4 shrink-0" />
                              </div>
                              {cli.logoUrl ? (
                                <img src={cli.logoUrl} alt={cli.name} className="w-10 h-10 rounded-lg object-contain bg-white border p-1 shrink-0" />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold text-sm shrink-0">
                                  {cli.name[0]}
                                </div>
                              )}
                              <div>
                                <h4 className={`text-xs font-bold ${isDark ? "text-white" : "text-slate-900"}`}>{cli.name}</h4>
                                {cli.industry && <p className={`text-[10px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>{cli.industry}</p>}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() => setEditingPartner(cli)}
                                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                                  isDark ? "border-slate-800 text-slate-300 hover:bg-slate-800" : "border-slate-250 text-slate-700 hover:bg-slate-100"
                                }`}
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteConfirm({ type: "partner", id: cli.id, title: cli.name })}
                                className="p-2 rounded-lg border border-red-500/20 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className={`p-6 rounded-2xl border space-y-6 ${isDark ? "bg-slate-900/40 border-slate-880" : "bg-slate-50/50 border-slate-205"}`}>
                    <h4 className={`text-sm font-bold uppercase tracking-wider ${isDark ? "text-white" : "text-slate-900"}`}>
                      {editingPartner.id ? "Edit Partner" : "Add Partner"}
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Brand Name *</label>
                        <input
                          type="text"
                          value={editingPartner.name || ""}
                          onChange={(e) => setEditingPartner({ ...editingPartner, name: e.target.value })}
                          placeholder="e.g. Al Mukhtar Cleaning Services"
                          className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Sector / Industry (Optional)</label>
                        <input
                          type="text"
                          value={editingPartner.industry || ""}
                          onChange={(e) => setEditingPartner({ ...editingPartner, industry: e.target.value })}
                          placeholder="e.g. Facilities Management or Engineering"
                          className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Affiliate Website URL (Optional)</label>
                        <input
                          type="text"
                          value={editingPartner.website || ""}
                          onChange={(e) => setEditingPartner({ ...editingPartner, website: e.target.value })}
                          placeholder="e.g., https://almukhtargroup.com"
                          className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-405" : "text-slate-700"}`}>Logo Upload (Replaces Previous)</label>
                        <div className="flex items-center gap-3">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleImageUpload(
                                  file, 
                                  "partner", 
                                  (p) => setEditingPartner({ ...editingPartner, logoUrl: p }),
                                  editingPartner.logoUrl
                                );
                              }
                            }}
                            className="hidden"
                            id="part-logo-input"
                          />
                          <label
                            htmlFor="part-logo-input"
                            className="px-4 py-2.5 border rounded-lg hover:bg-slate-500/5 cursor-pointer text-xs font-bold flex items-center gap-1.5 transition-colors"
                          >
                            <Upload className="w-4 h-4 text-emerald-500" />
                            <span>Upload Logo</span>
                          </label>
                          {editingPartner.logoUrl && (
                            <div className="flex items-center gap-2">
                              <img src={editingPartner.logoUrl} alt="Logo Preview" className="w-10 h-10 object-contain rounded-lg border bg-white p-1" />
                              <button
                                type="button"
                                onClick={() => {
                                  const url = editingPartner.logoUrl;
                                  if (url) {
                                    if (tempFiles.includes(url)) {
                                      discardTempFiles([url]);
                                      setTempFiles(prev => prev.filter(p => p !== url));
                                    }
                                  }
                                  setEditingPartner({ ...editingPartner, logoUrl: "" });
                                }}
                                className="px-2 py-1 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded text-[10px] font-bold cursor-pointer transition-colors"
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1.5 md:col-span-2">
                        <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-750"}`}>Short description (displayed directly on hovering partner card)*</label>
                        <textarea
                          rows={2}
                          value={editingPartner.description || ""}
                          onChange={(e) => setEditingPartner({ ...editingPartner, description: e.target.value })}
                          placeholder="e.g., Elite provider of facilities compliance across Dubai Airport terminals and hospitality nodes."
                          className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 border-t pt-4 border-slate-500/10">
                      <button
                        onClick={savePartner}
                        disabled={isSaving}
                        className={`px-5 py-2.5 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md transition-all duration-300 ${
                          buttonSuccess["partners"] 
                            ? "bg-emerald-600 hover:bg-emerald-700" 
                            : "bg-[#e31e24] hover:bg-red-650"
                        }`}
                      >
                        {buttonSuccess["partners"] ? (
                          <motion.div 
                            initial={{ scale: 0.5, opacity: 0 }} 
                            animate={{ scale: 1, opacity: 1 }} 
                            className="flex items-center gap-1.5"
                          >
                            <Check className="w-4 h-4" />
                            <span>Success !</span>
                          </motion.div>
                        ) : (
                          <>
                            <Save className="w-4 h-4" />
                            <span>{isSaving ? "Saving details..." : "Register Partner"}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. OCCUPATIONAL SPECIALIZATIONS */}
            {selectedSiteSetupSection === "specializations" && (
              <div className="space-y-6">
                {!editingSpecialization ? (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center bg-slate-500/5 p-4 rounded-xl">
                      <span className={`text-xs font-bold ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                        Managing {localCategoryGroups.length} registered occupational specializations
                        {!specializationSearch && (
                          <span className="ml-2 text-[10px] font-normal text-slate-400 dark:text-slate-500">
                            (Drag cards to re-order)
                          </span>
                        )}
                      </span>
                      <button
                        onClick={() => {
                          setEditingSpecialization({});
                          setSpecializationCategoriesInput("");
                        }}
                        className="px-4 py-2 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Specialization</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {localCategoryGroups
                        .filter(cg => !specializationSearch || cg.title.toLowerCase().includes(specializationSearch.toLowerCase()))
                        .map((cg, index) => {
                          const isDragging = draggedSpecializationIndex === index;
                          return (
                            <div
                              key={cg.id}
                              draggable={!specializationSearch}
                              onDragStart={(e) => handleSpecializationDragStart(e, index)}
                              onDragOver={(e) => handleSpecializationDragOver(e, index)}
                              onDragEnd={handleSpecializationDragEnd}
                              className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 transition-all ${
                                isDragging 
                                  ? "opacity-40 scale-[0.98] border-dashed border-[#e31e24] bg-slate-500/5"
                                  : isDark 
                                    ? "bg-slate-900/10 border-slate-900 hover:border-slate-800 hover:bg-slate-900/25" 
                                    : "bg-white border-slate-150 hover:border-slate-250 shadow-2xs hover:shadow-xs"
                              }`}
                            >
                              <div className="space-y-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-center gap-2 min-w-0">
                                    {!specializationSearch && (
                                      <div className="cursor-grab p-1 hover:bg-slate-500/10 rounded-lg active:cursor-grabbing text-slate-400 shrink-0">
                                        <GripVertical className="w-4 h-4" />
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <h4 className={`text-sm font-extrabold truncate ${isDark ? "text-slate-100" : "text-slate-900"}`}>{cg.title}</h4>
                                      <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-[#e31e24]/10 text-[#e31e24] mt-0.5 inline-block uppercase tracking-wider">{cg.sourcingClassification || "Technical Team"}</span>
                                    </div>
                                  </div>
                                </div>
                                <p className="text-[11px] text-slate-400 line-clamp-2">{cg.description}</p>
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {(cg.categories || []).slice(0, 5).map((cat, i) => (
                                    <span key={i} className={`text-[10px] px-2.5 py-1 rounded-lg border font-mono ${isDark ? "bg-slate-950 border-slate-880 text-slate-400" : "bg-slate-50 border-slate-100 text-slate-600"}`}>
                                      {cat}
                                    </span>
                                  ))}
                                  {(cg.categories || []).length > 5 && (
                                    <span className={`text-[10px] px-2.5 py-1 rounded-lg border font-mono font-bold ${isDark ? "bg-slate-950 border-slate-880 text-[#e31e24]" : "bg-red-50 border-red-100 text-[#e31e24]"}`}>
                                      +{(cg.categories || []).length - 5} More
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center justify-end gap-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
                                <button
                                  onClick={() => {
                                    setEditingSpecialization(cg);
                                    setSpecializationCategoriesInput((cg.categories || []).join("\n"));
                                  }}
                                  className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                                    isDark 
                                      ? "border-slate-800 text-slate-300 hover:bg-slate-800" 
                                      : "border-slate-200 text-slate-600 hover:bg-slate-100"
                                  }`}
                                  title="Edit"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setDeleteConfirm({
                                      type: "specialization",
                                      id: cg.id,
                                      title: `${cg.title} (${(cg.categories || []).length} trade categories)`
                                    });
                                  }}
                                  className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                                    isDark 
                                      ? "border-red-950 text-red-400 hover:bg-red-500/10" 
                                      : "border-red-100 text-[#e31e24] hover:bg-red-50"
                                  }`}
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                ) : (
                  <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-800/80" : "bg-white border-slate-205 shadow-sm"} max-w-2xl mx-auto space-y-6`}>
                    <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                      <div className="p-2.5 rounded-xl bg-red-500/10 text-[#e31e24]">
                        <Briefcase className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
                          {editingSpecialization.id ? "Edit Occupational Group" : "Create Occupational Group"}
                        </h3>
                        <p className={`text-[10px] ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                          Configure specialized categories of labor and trade skills you supply.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Group Title</label>
                          <input
                            type="text"
                            placeholder="e.g. Heavy Equipment Operators"
                            value={editingSpecialization.title || ""}
                            onChange={(e) => setEditingSpecialization({ ...editingSpecialization, title: e.target.value })}
                            className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                              isDark 
                                ? "bg-slate-900 border-slate-800 text-white focus:border-[#e31e24]" 
                                : "bg-white border-slate-205 text-slate-900 focus:border-[#e31e24]"
                            }`}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Group Icon Identifier</label>
                          <input
                            type="text"
                            placeholder="e.g. Truck, Shield, HardHat, Hammer"
                            value={editingSpecialization.iconName || ""}
                            onChange={(e) => setEditingSpecialization({ ...editingSpecialization, iconName: e.target.value })}
                            className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                              isDark 
                                ? "bg-slate-900 border-slate-800 text-white focus:border-[#e31e24]" 
                                : "bg-white border-slate-205 text-slate-900 focus:border-[#e31e24]"
                            }`}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Sourcing Scope Description</label>
                        <textarea
                          rows={3}
                          placeholder="Provide a high-level summary of candidate sourcing protocols, trade certificates required, and regional recruitment coverage."
                          value={editingSpecialization.description || ""}
                          onChange={(e) => setEditingSpecialization({ ...editingSpecialization, description: e.target.value })}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                            isDark 
                              ? "bg-slate-900 border-slate-800 text-white focus:border-[#e31e24]" 
                              : "bg-white border-slate-205 text-slate-900 focus:border-[#e31e24]"
                          }`}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Sourcing Classification Category</label>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            "Technical & Civil",
                            "Hospitality & Retail",
                            "Corporate & Security",
                            "Medical & Nursing",
                            "Industrial & Technical",
                            "Manufacturing & Ag"
                          ].map((classif) => (
                            <button
                              key={classif}
                              type="button"
                              onClick={() => setEditingSpecialization({ ...editingSpecialization, sourcingClassification: classif })}
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                                editingSpecialization.sourcingClassification === classif
                                  ? "bg-[#e31e24] text-white border border-[#e31e24]"
                                  : isDark 
                                    ? "bg-slate-800 text-slate-300 border border-slate-750 hover:bg-slate-750" 
                                    : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
                              }`}
                            >
                              {classif}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Categories Area */}
                      <div className="space-y-1.5">
                        <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Specialized Trade Roles (One per line)</label>
                        <textarea
                          rows={8}
                          placeholder="Electricians & Assistants&#10;Plumbers & Pipe Fitters&#10;Electric & Gas Welders"
                          value={specializationCategoriesInput}
                          onChange={(e) => setSpecializationCategoriesInput(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] font-mono ${
                            isDark 
                              ? "bg-slate-900 border-slate-800 text-white placeholder-slate-600 focus:border-[#e31e24]" 
                              : "bg-white border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                          }`}
                        />
                        <p className={`text-[10px] ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                          Enter each specialized trade role or job position category on a new line. They will be displayed as tags.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end pt-4 border-t border-slate-100 dark:border-slate-800">

                      <button
                        onClick={() => {
                          if (!editingSpecialization?.title) {
                            notifyError("Specialization title is required.");
                            return;
                          }
                          triggerSiteSetupSave("specialization");
                        }}
                        disabled={isSaving}
                        className="px-5 py-2 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-4 h-4" />
                        <span>{isSaving ? "Saving..." : "Save Group"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. THE BENCHMARK OF ETHICAL SOURCED MOBILIZATION */}
            {selectedSiteSetupSection === "benchmark" && (
              <div className="space-y-6">
                <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-850" : "bg-white border-slate-205 shadow-sm"} space-y-4`}>
                  <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"} flex items-center gap-2`}>
                    <Sparkles className="w-4 h-4 text-[#e31e24]" />
                    <span>The Benchmark of Ethical Sourced Mobilization</span>
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Headline Title</label>
                      <input
                        type="text"
                        value={benchmarkTitle}
                        onChange={(e) => setBenchmarkTitle(e.target.value)}
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Section Description</label>
                      <textarea
                        rows={3}
                        value={benchmarkDesc}
                        onChange={(e) => setBenchmarkDesc(e.target.value)}
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>

                    {/* Stats List */}
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Metrics & Stats Indicators</h4>
                        <button
                          type="button"
                          onClick={addBenchmarkStat}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-750 text-white font-extrabold text-[10px] rounded-lg flex items-center gap-1 cursor-pointer shadow-sm transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Stat Indicator</span>
                        </button>
                      </div>
                      
                      {benchmarkStats.length === 0 ? (
                        <div className={`p-8 text-center rounded-xl border border-dashed ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-450"} text-xs`}>
                          No stat indicators. Click the button above to add one.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {benchmarkStats.map((stat, idx) => {
                            const isDragging = draggedBenchmarkStatIndex === idx;
                            const isLocked = stat.label?.toLowerCase().includes("years of excellence") || stat.desc?.toLowerCase().includes("established");
                            
                            // Dynamically force values for the locked card
                            const displayVal = isLocked ? `${new Date().getFullYear() - getEstYear()}+` : stat.val;
                            const displayLabel = isLocked ? "Years of Excellence" : stat.label;
                            const displayDesc = isLocked ? `Established in ${getEstYear()}` : stat.desc;

                            return (
                              <div
                                key={idx}
                                draggable={!isLocked}
                                onDragStart={(e) => {
                                  if (isLocked) {
                                    e.preventDefault();
                                    return;
                                  }
                                  handleBenchmarkStatDragStart(e, idx);
                                }}
                                onDragOver={(e) => {
                                  if (isLocked) return;
                                  handleBenchmarkStatDragOver(e, idx);
                                }}
                                onDragEnd={handleBenchmarkStatDragEnd}
                                className={`p-4 rounded-xl border transition-all select-none space-y-3 ${
                                  isDragging
                                    ? "opacity-40 scale-[0.98] border-dashed border-[#e31e24] bg-slate-500/5"
                                    : isLocked
                                      ? (isDark ? "cursor-default border-[#e31e24]/40 bg-red-950/20" : "cursor-default border-red-200 bg-red-50/70")
                                      : (isDark ? "cursor-grab active:cursor-grabbing hover:border-slate-300 bg-slate-950/60 border-slate-850 hover:border-slate-800" : "cursor-grab active:cursor-grabbing hover:border-slate-300 bg-slate-50 border-slate-200")
                                }`}
                              >
                                <div className="flex items-center justify-between" onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <div className="flex items-center gap-1.5">
                                    {!isLocked && <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab active:cursor-grabbing" />}
                                    <span className="text-[10px] font-mono text-[#e31e24] font-black">Stat #{idx + 1}</span>
                                    {isLocked && (
                                      <span className="text-[9px] bg-red-500/15 text-[#e31e24] px-2 py-0.5 rounded font-black uppercase tracking-wider font-sans">
                                        Locked (Auto-calculated)
                                      </span>
                                    )}
                                  </div>
                                  
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="text"
                                      placeholder="Highlight class"
                                      value={stat.highlightColor}
                                      onChange={(e) => {
                                        const updated = [...benchmarkStats];
                                        updated[idx].highlightColor = e.target.value;
                                        setBenchmarkStats(updated);
                                      }}
                                      className={`text-[10px] p-1 rounded border font-mono w-28 ${
                                        isDark ? "bg-slate-900 border-slate-800 text-slate-300" : "bg-white border-slate-250 text-slate-600"
                                      }`}
                                      draggable={false}
                                      disabled={isLocked}
                                    />
                                    
                                    {!isLocked && (
                                      <button
                                        type="button"
                                        onClick={() => deleteBenchmarkStat(idx)}
                                        className="p-1 text-red-500 hover:text-red-600 hover:bg-red-500/10 rounded transition-colors cursor-pointer"
                                        title="Delete Stat Indicator"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              
                              <div className="grid grid-cols-2 gap-2" onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                <div>
                                  <label className="text-[9px] font-mono text-slate-400">Value</label>
                                  <input
                                    type="text"
                                    value={displayVal}
                                    onChange={(e) => {
                                      if (isLocked) return;
                                      const updated = [...benchmarkStats];
                                      updated[idx].val = e.target.value;
                                      setBenchmarkStats(updated);
                                    }}
                                    className={`w-full p-2 rounded border text-xs cursor-default ${
                                      isLocked
                                        ? (isDark ? "bg-slate-900/50 border-slate-800/80 text-slate-400 font-medium" : "bg-slate-100/80 border-slate-200 text-slate-400 font-medium")
                                        : (isDark ? "bg-slate-900 border-slate-800 text-slate-350" : "bg-white border-slate-250 text-slate-750")
                                    }`}
                                    draggable={false}
                                    disabled={isLocked}
                                  />
                                </div>
                                <div>
                                  <label className="text-[9px] font-mono text-slate-400">Label</label>
                                  <input
                                    type="text"
                                    value={displayLabel}
                                    onChange={(e) => {
                                      if (isLocked) return;
                                      const updated = [...benchmarkStats];
                                      updated[idx].label = e.target.value;
                                      setBenchmarkStats(updated);
                                    }}
                                    className={`w-full p-2 rounded border text-xs cursor-default ${
                                      isLocked
                                        ? (isDark ? "bg-slate-900/50 border-slate-800/80 text-slate-400 font-medium" : "bg-slate-100/80 border-slate-200 text-slate-400 font-medium")
                                        : (isDark ? "bg-slate-900 border-slate-800 text-slate-350" : "bg-white border-slate-250 text-slate-750")
                                    }`}
                                    draggable={false}
                                    disabled={isLocked}
                                  />
                                </div>
                              </div>
                              
                              <div onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                <label className="text-[9px] font-mono text-slate-400">Sub-description / Context Text</label>
                                <input
                                  type="text"
                                  value={displayDesc}
                                  onChange={(e) => {
                                    if (isLocked) return;
                                    const updated = [...benchmarkStats];
                                    updated[idx].desc = e.target.value;
                                    setBenchmarkStats(updated);
                                  }}
                                  className={`w-full p-2 rounded border text-xs cursor-default ${
                                    isLocked
                                      ? (isDark ? "bg-slate-900/50 border-slate-800/80 text-slate-400 font-medium" : "bg-slate-100/80 border-slate-200 text-slate-400 font-medium")
                                      : (isDark ? "bg-slate-900 border-slate-800 text-slate-350" : "bg-white border-slate-250 text-slate-750")
                                  }`}
                                  draggable={false}
                                  disabled={isLocked}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                  <div className="flex justify-end pt-4 border-t border-slate-800">
                    <button
                      onClick={() => triggerSiteSetupSave("section", "benchmark")}
                      disabled={isSaving}
                      className="px-6 py-2.5 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {buttonSuccess["site-setup-benchmark"] ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Saved Successfully!</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>{isSaving ? "Saving..." : "Save Benchmark Section"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 4. SOURCING & ORIENTATION PROCEDURES */}
            {selectedSiteSetupSection === "procedures" && (
              <div className="space-y-6">
                <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-850" : "bg-white border-slate-205 shadow-sm"} space-y-4`}>
                  <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"} flex items-center gap-2`}>
                    <Activity className="w-4 h-4 text-[#e31e24]" />
                    <span>Sourcing & Orientation Procedures</span>
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Headline Title</label>
                      <input
                        type="text"
                        value={proceduresTitle}
                        onChange={(e) => setProceduresTitle(e.target.value)}
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Section Sub-description</label>
                      <textarea
                        rows={4}
                        value={proceduresDesc}
                        onChange={(e) => setProceduresDesc(e.target.value)}
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>

                    {/* Sourcing & Orientation Steps List */}
                    <div className="space-y-4 pt-4 border-t border-slate-700/30">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Recruitment & Selection Steps</h4>
                          <p className="text-[10px] text-slate-500">Edit individual recruitment procedure workflow steps</p>
                        </div>
                        <button
                          type="button"
                          onClick={addSelectionStep}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-750 text-white font-extrabold text-[10px] rounded-lg flex items-center gap-1 cursor-pointer shadow-sm transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Step</span>
                        </button>
                      </div>

                      {selectionStepsList.length === 0 ? (
                        <div className={`p-8 text-center rounded-xl border border-dashed ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-450"} text-xs`}>
                          No steps defined. Click the button above to add a new recruitment step.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {selectionStepsList.map((step, idx) => {
                            const isDragging = draggedSelectionStepIndex === idx;
                            return (
                              <div
                                key={step.id || idx}
                                draggable={true}
                                onDragStart={(e) => handleSelectionStepDragStart(e, idx)}
                                onDragOver={(e) => handleSelectionStepDragOver(e, idx)}
                                onDragEnd={handleSelectionStepDragEnd}
                                className={`p-4 rounded-xl border transition-all cursor-grab active:cursor-grabbing select-none ${
                                  isDragging
                                    ? "opacity-40 scale-[0.98] border-dashed border-[#e31e24] bg-slate-500/5"
                                    : isDark ? "bg-slate-950/60 border-slate-850 hover:border-slate-800" : "bg-slate-50 border-slate-200 hover:border-slate-300"
                                } space-y-3`}
                              >
                                <div className="flex items-center justify-between border-b border-slate-750/20 pb-2" onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <div className="flex items-center gap-2">
                                    <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab active:cursor-grabbing" />
                                    <span className="text-xs font-mono font-extrabold text-cyan-500 bg-cyan-500/10 px-2 py-0.5 rounded">
                                      Step {idx + 1}
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => deleteSelectionStep(idx)}
                                    className="p-1 text-red-500 hover:text-red-600 hover:bg-red-500/10 rounded transition-colors cursor-pointer"
                                    title="Delete Step"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div className="grid grid-cols-1 gap-3" onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <div>
                                    <label className="text-[9px] font-mono text-slate-400 block mb-1">Step Title</label>
                                    <input
                                      type="text"
                                      value={step.title}
                                      onChange={(e) => {
                                        const updated = [...selectionStepsList];
                                        updated[idx].title = e.target.value;
                                        setSelectionStepsList(updated);
                                      }}
                                      className={`w-full p-2 rounded border text-xs ${
                                        isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"
                                      }`}
                                      draggable={false}
                                    />
                                  </div>

                                  <div>
                                    <label className="text-[9px] font-mono text-slate-400 block mb-1">Step Description</label>
                                    <textarea
                                      rows={2}
                                      value={step.description}
                                      onChange={(e) => {
                                        const updated = [...selectionStepsList];
                                        updated[idx].description = e.target.value;
                                        setSelectionStepsList(updated);
                                      }}
                                      className={`w-full p-2 rounded border text-xs ${
                                        isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"
                                      }`}
                                      draggable={false}
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-800">
                    <button
                      onClick={() => triggerSiteSetupSave("section", "procedures")}
                      disabled={isSaving}
                      className="px-6 py-2.5 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {buttonSuccess["site-setup-procedures"] ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Saved Successfully!</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>{isSaving ? "Saving..." : "Save Sourcing Procedures"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 5. WHY PARTNER WITH US */}
            {selectedSiteSetupSection === "partner-us" && (
              <div className="space-y-6">
                <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-850" : "bg-white border-slate-205 shadow-sm"} space-y-4`}>
                  <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"} flex items-center gap-2`}>
                    <Users className="w-4 h-4 text-[#e31e24]" />
                    <span>Why Partner With Us? (Unique Selling Propositions)</span>
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Headline Title</label>
                      <input
                        type="text"
                        value={partnerUsTitle}
                        onChange={(e) => setPartnerUsTitle(e.target.value)}
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Section Sub-description</label>
                      <textarea
                        rows={3}
                        value={partnerUsDesc}
                        onChange={(e) => setPartnerUsDesc(e.target.value)}
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>

                    {/* USP Cards List */}
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between">
                        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">USP Feature Cards</h4>
                        <button
                          type="button"
                          onClick={addPartnerUsCard}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-750 text-white font-extrabold text-[10px] rounded-lg flex items-center gap-1 cursor-pointer shadow-sm transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add USP Card</span>
                        </button>
                      </div>

                      {partnerUsCards.length === 0 ? (
                        <div className={`p-8 text-center rounded-xl border border-dashed ${isDark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-450"} text-xs`}>
                          No USP cards defined. Click the button above to add a new selling proposition card.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {partnerUsCards.map((card, idx) => {
                            const isDragging = draggedPartnerUsCardIndex === idx;
                            return (
                              <div
                                key={idx}
                                draggable={true}
                                onDragStart={(e) => handlePartnerUsCardDragStart(e, idx)}
                                onDragOver={(e) => handlePartnerUsCardDragOver(e, idx)}
                                onDragEnd={handlePartnerUsCardDragEnd}
                                className={`p-4 rounded-xl border transition-all cursor-grab active:cursor-grabbing select-none ${
                                  isDragging
                                    ? "opacity-40 scale-[0.98] border-dashed border-[#e31e24] bg-slate-500/5"
                                    : isDark ? "bg-slate-950/60 border-slate-850 hover:border-slate-800" : "bg-slate-50 border-slate-200 hover:border-slate-300"
                                } space-y-3`}
                              >
                                <div className="flex items-center justify-between" onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <div className="flex items-center gap-1.5">
                                    <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab active:cursor-grabbing" />
                                    <span className="text-[10px] font-mono text-cyan-500 font-bold">Card #{idx + 1}</span>
                                  </div>
                                  
                                  <div className="flex gap-2 items-center">
                                    <select
                                      value={card.colorType}
                                      onChange={(e) => {
                                        const updated = [...partnerUsCards];
                                        updated[idx].colorType = e.target.value as any;
                                        setPartnerUsCards(updated);
                                      }}
                                      className={`text-[10px] p-1 rounded border ${
                                        isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200 text-slate-800"
                                      }`}
                                      draggable={false}
                                    >
                                      <option value="blue">Blue Palette</option>
                                      <option value="red">Red Palette</option>
                                    </select>
                                    
                                    <input
                                      type="text"
                                      placeholder="Icon (e.g. Users, Clock, Award)"
                                      value={card.iconName}
                                      onChange={(e) => {
                                        const updated = [...partnerUsCards];
                                        updated[idx].iconName = e.target.value;
                                        setPartnerUsCards(updated);
                                      }}
                                      className={`text-[10px] p-1 rounded border font-mono w-20 ${
                                        isDark ? "bg-slate-900 border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-600"
                                      }`}
                                      draggable={false}
                                    />

                                    <button
                                      type="button"
                                      onClick={() => deletePartnerUsCard(idx)}
                                      className="p-1 text-red-500 hover:text-red-600 hover:bg-red-500/10 rounded transition-colors cursor-pointer"
                                      title="Delete Card"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                                
                                <div onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <label className="text-[9px] font-mono text-slate-400 block">Title</label>
                                  <input
                                    type="text"
                                    value={card.title}
                                    onChange={(e) => {
                                      const updated = [...partnerUsCards];
                                      updated[idx].title = e.target.value;
                                      setPartnerUsCards(updated);
                                    }}
                                    className={`w-full p-2 rounded border text-xs font-bold ${
                                      isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"
                                    }`}
                                    draggable={false}
                                  />
                                </div>
                                
                                <div onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <label className="text-[9px] font-mono text-slate-400 block">Description Text</label>
                                  <textarea
                                    rows={2}
                                    value={card.description}
                                    onChange={(e) => {
                                      const updated = [...partnerUsCards];
                                      updated[idx].description = e.target.value;
                                      setPartnerUsCards(updated);
                                    }}
                                    className={`w-full p-2 rounded border text-xs ${
                                      isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"
                                    }`}
                                    draggable={false}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-800">
                    <button
                      onClick={() => triggerSiteSetupSave("section", "partner-us")}
                      disabled={isSaving}
                      className="px-6 py-2.5 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {buttonSuccess["site-setup-partner-us"] ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Saved Successfully!</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>{isSaving ? "Saving..." : "Save Why Partner With Us"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 6. PRIVACY POLICY */}
            {selectedSiteSetupSection === "privacy-policy" && (
              <div className="space-y-6">
                <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-850" : "bg-white border-slate-205 shadow-sm"} space-y-4`}>
                  <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"} flex items-center gap-2`}>
                    <ShieldCheck className="w-4 h-4 text-[#e31e24]" />
                    <span>Privacy Policy Editor</span>
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Document ID Code</label>
                      <input
                        type="text"
                        value={privacyDocId}
                        onChange={(e) => setPrivacyDocId(e.target.value)}
                        placeholder="AL-POL-2026-04"
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Effective Date</label>
                      <input
                        type="text"
                        value={privacyEffectiveDate}
                        onChange={(e) => setPrivacyEffectiveDate(e.target.value)}
                        placeholder="June 16, 2026"
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <label className="text-[10px] font-mono tracking-wider block text-slate-400">Policy Text Content (Numbered & Paragraphs)</label>
                    <textarea
                      rows={14}
                      value={privacyText}
                      onChange={(e) => setPrivacyText(e.target.value)}
                      placeholder="Use blank lines to separate sections/paragraphs."
                      className={`w-full p-3 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] font-mono ${
                        isDark ? "bg-slate-950 border-slate-800 text-white placeholder-slate-600" : "bg-slate-50 border-slate-205 text-slate-900"
                      }`}
                    />
                    <p className="text-[10px] text-slate-400 italic">Tip: Use double-newlines to automatically group sections during compilation.</p>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-800">
                    <button
                      onClick={() => triggerSiteSetupSave("section", "privacy-policy")}
                      disabled={isSaving}
                      className="px-6 py-2.5 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {buttonSuccess["site-setup-privacy-policy"] ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Saved Successfully!</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>{isSaving ? "Saving..." : "Save Privacy Policy"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 7. TERMS & CONDITIONS */}
            {selectedSiteSetupSection === "terms-conditions" && (
              <div className="space-y-6">
                <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-850" : "bg-white border-slate-205 shadow-sm"} space-y-4`}>
                  <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"} flex items-center gap-2`}>
                    <FileText className="w-4 h-4 text-cyan-500" />
                    <span>Terms & Conditions Editor</span>
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Document ID Code</label>
                      <input
                        type="text"
                        value={termsDocId}
                        onChange={(e) => setTermsDocId(e.target.value)}
                        placeholder="AL-TOS-2026-09"
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-cyan-500 ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-450">Effective Date</label>
                      <input
                        type="text"
                        value={termsEffectiveDate}
                        onChange={(e) => setTermsEffectiveDate(e.target.value)}
                        placeholder="June 16, 2026"
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-cyan-500 ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <label className="text-[10px] font-mono tracking-wider block text-slate-400">Terms Text Content (Numbered & Paragraphs)</label>
                    <textarea
                      rows={14}
                      value={termsText}
                      onChange={(e) => setTermsText(e.target.value)}
                      placeholder="Use blank lines to separate sections/paragraphs."
                      className={`w-full p-3 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-cyan-500 font-mono ${
                        isDark ? "bg-slate-950 border-slate-800 text-white placeholder-slate-600" : "bg-slate-50 border-slate-205 text-slate-900"
                      }`}
                    />
                    <p className="text-[10px] text-slate-400 italic">Tip: Use double-newlines to automatically group sections during compilation.</p>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-800">
                    <button
                      onClick={() => triggerSiteSetupSave("section", "terms-conditions")}
                      disabled={isSaving}
                      className="px-6 py-2.5 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {buttonSuccess["site-setup-terms-conditions"] ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Saved Successfully!</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>{isSaving ? "Saving..." : "Save Terms & Conditions"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 8. CSR (CORPORATE SOCIAL RESPONSIBILITY) */}
            {selectedSiteSetupSection === "csr" && (
              <div className="space-y-6">
                <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/40 border-slate-800/80" : "bg-white border-slate-205 shadow-sm"} space-y-6`}>
                  <div className="flex items-center gap-3 pb-4 border-b border-slate-500/10">
                    <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-xl">
                      <Heart className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <h3 className={`text-sm font-black ${isDark ? "text-white" : "text-slate-900"}`}>
                        Corporate Social Responsibility (CSR) Settings
                      </h3>
                      <p className="text-[10px] text-slate-400">Manage sustainable development initiatives and community investments.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5 text-left">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400 font-bold uppercase">CSR Page Title</label>
                      <input
                        type="text"
                        value={csrTitle}
                        onChange={(e) => setCsrTitle(e.target.value)}
                        placeholder="Corporate Social Responsibility (CSR)"
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-cyan-500 ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5 text-left">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400 font-bold uppercase">CSR Page Subtitle</label>
                      <input
                        type="text"
                        value={csrSubtitle}
                        onChange={(e) => setCsrSubtitle(e.target.value)}
                        placeholder="Sustainable Development Commitment"
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-cyan-500 ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1 text-left">
                    <label className="text-[10px] font-mono tracking-wider block text-slate-400 font-bold uppercase">CSR Initiatives & Content (Sections & Paragraphs)</label>
                    <textarea
                      rows={14}
                      value={csrText}
                      onChange={(e) => setCsrText(e.target.value)}
                      placeholder="e.g.&#10;1. Ethical Recruitment & International Compliance&#10;Asia Link Services proudly advocates and strictly implements transparent and compliant recruitment standards..."
                      className={`w-full p-3 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-cyan-500 font-mono ${
                        isDark ? "bg-slate-950 border-slate-800 text-white placeholder-slate-600" : "bg-slate-50 border-slate-205 text-slate-900"
                      }`}
                    />
                    <p className="text-[10px] text-slate-400 italic mt-1.5">Tip: Use double-newlines to separate different initiatives. Start each section block with the Title on the first line, followed immediately by the paragraph text on subsequent lines.</p>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => triggerSiteSetupSave("section", "csr")}
                      disabled={isSaving}
                      className="px-6 py-2.5 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {buttonSuccess["site-setup-csr"] ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Saved Successfully!</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>{isSaving ? "Saving..." : "Save CSR Guidelines"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 11. SERVICES & DEPLOYMENT WORKFLOW */}
            {selectedSiteSetupSection === "services-workflow" && (
              <div className="space-y-6">
                <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-850" : "bg-white border-slate-205 shadow-sm"} space-y-4`}>
                  <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"} flex items-center gap-2`}>
                    <Briefcase className="w-4 h-4 text-[#e31e24]" />
                    <span>Dynamic Services & Deployment Steps</span>
                  </h3>
                  
                  <div className="space-y-6">
                    {/* Services */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-800/20">
                        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Dynamic Services Offered</h4>
                        <button
                          type="button"
                          onClick={addService}
                          className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Service</span>
                        </button>
                      </div>

                      {servicesList.length === 0 ? (
                        <div className="text-center py-6 text-xs text-slate-500 italic">
                          No services added. Click "Add Service" above.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {servicesList.map((srv, idx) => {
                            const colorPresets = [
                              { name: "Blue / Cyan", color: "from-blue-500/20 to-cyan-500/20 text-cyan-500", lightColor: "bg-cyan-50 text-[#0073aa] border-cyan-100" },
                              { name: "Purple / Indigo", color: "from-purple-500/20 to-indigo-500/20 text-indigo-400", lightColor: "bg-indigo-50 text-indigo-700 border-indigo-150" },
                              { name: "Emerald / Teal", color: "from-emerald-500/20 to-teal-500/20 text-emerald-400", lightColor: "bg-emerald-50 text-emerald-700 border-emerald-150" },
                              { name: "Amber / Orange", color: "from-amber-500/20 to-orange-500/20 text-amber-400", lightColor: "bg-amber-50 text-amber-700 border-amber-150" },
                              { name: "Rose / Red", color: "from-rose-500/20 to-red-500/20 text-rose-400", lightColor: "bg-rose-50 text-[#e31e24] border-rose-150" },
                              { name: "Pink / Rose", color: "from-pink-500/20 to-rose-500/20 text-pink-400", lightColor: "bg-pink-50 text-pink-700 border-pink-150" }
                            ];

                            const isDragging = draggedServiceIndex === idx;

                            return (
                              <div
                                key={srv.id || idx}
                                draggable={true}
                                onDragStart={(e) => handleServiceDragStart(e, idx)}
                                onDragOver={(e) => handleServiceDragOver(e, idx)}
                                onDragEnd={handleServiceDragEnd}
                                className={`p-4 rounded-xl border transition-all cursor-grab active:cursor-grabbing select-none ${
                                  isDragging
                                    ? "opacity-40 scale-[0.98] border-dashed border-[#e31e24] bg-slate-500/5"
                                    : isDark ? "bg-slate-950/60 border-slate-850 hover:border-slate-800" : "bg-slate-50 border-slate-200 hover:border-slate-300"
                                } space-y-3`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/50 dark:border-slate-850" onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <div className="flex items-center gap-2">
                                    <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab active:cursor-grabbing" />
                                    <span className="text-xs font-mono font-bold text-slate-400">#{idx + 1}</span>
                                    <input
                                      type="text"
                                      placeholder="Category/Slug (e.g. Skill Testing)"
                                      value={srv.slug}
                                      onChange={(e) => {
                                        const updated = [...servicesList];
                                        updated[idx].slug = e.target.value;
                                        setServicesList(updated);
                                      }}
                                      className={`text-xs p-1 px-2 font-bold rounded border ${
                                        isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200 text-slate-800"
                                      }`}
                                      draggable={false}
                                    />
                                  </div>
                                  
                                  <div className="flex flex-wrap items-center gap-2">
                                    {/* Theme Preset Choice */}
                                    <span className="text-[10px] text-slate-400 font-mono">Theme:</span>
                                    <select
                                      value={
                                        colorPresets.find(p => p.color === srv.color)?.name || "Blue / Cyan"
                                      }
                                      onChange={(e) => {
                                        const selectedPreset = colorPresets.find(p => p.name === e.target.value);
                                        if (selectedPreset) {
                                          const updated = [...servicesList];
                                          updated[idx].color = selectedPreset.color;
                                          updated[idx].lightColor = selectedPreset.lightColor;
                                          setServicesList(updated);
                                        }
                                      }}
                                      className={`text-[10px] p-1 rounded border outline-none ${
                                        isDark ? "bg-slate-900 border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-600"
                                      }`}
                                    >
                                      {colorPresets.map(p => (
                                        <option key={p.name} value={p.name}>{p.name}</option>
                                      ))}
                                    </select>

                                    {/* Icon */}
                                    <input
                                      type="text"
                                      placeholder="Icon name"
                                      value={srv.iconName}
                                      onChange={(e) => {
                                        const updated = [...servicesList];
                                        updated[idx].iconName = e.target.value;
                                        setServicesList(updated);
                                      }}
                                      className={`text-[10px] p-1 rounded border font-mono w-24 ${
                                        isDark ? "bg-slate-900 border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-600"
                                      }`}
                                      title="Lucide Icon (e.g. Globe, Award, ShieldCheck, Heart)"
                                      draggable={false}
                                    />

                                    {/* Action Buttons */}
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => deleteService(idx)}
                                        className="p-1 text-red-500 hover:text-red-600 hover:bg-red-500/10 rounded transition-colors cursor-pointer"
                                        title="Delete Service"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4" onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <div className="space-y-1.5">
                                    <label className="text-[9px] font-mono text-slate-400 block">Service Title</label>
                                    <input
                                      type="text"
                                      value={srv.title}
                                      onChange={(e) => {
                                        const updated = [...servicesList];
                                        updated[idx].title = e.target.value;
                                        setServicesList(updated);
                                      }}
                                      className={`w-full p-2 rounded border text-xs font-bold ${
                                        isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"
                                      }`}
                                      draggable={false}
                                    />
                                  </div>

                                  <div className="space-y-1.5">
                                    <label className="text-[9px] font-mono text-slate-400 block">Short Description</label>
                                    <input
                                      type="text"
                                      value={srv.description}
                                      onChange={(e) => {
                                        const updated = [...servicesList];
                                        updated[idx].description = e.target.value;
                                        setServicesList(updated);
                                      }}
                                      className={`w-full p-2 rounded border text-xs ${
                                        isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"
                                      }`}
                                      draggable={false}
                                    />
                                  </div>
                                </div>

                                <div className="space-y-1.5" onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <label className="text-[9px] font-mono text-slate-400 block">Key Bullet Points (One per line)</label>
                                  <textarea
                                    rows={3}
                                    value={srv.points.join("\n")}
                                    onChange={(e) => {
                                      const updated = [...servicesList];
                                      updated[idx].points = e.target.value.split("\n").filter(Boolean);
                                      setServicesList(updated);
                                    }}
                                    className={`w-full p-2 rounded border text-xs font-mono ${
                                      isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"
                                    }`}
                                    draggable={false}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Workflow steps */}
                    <div className="space-y-3 pt-6 border-t border-slate-800/40">
                      <div className="flex justify-between items-center pb-2">
                        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Deployment Workflow Steps</h4>
                        <button
                          type="button"
                          onClick={addWorkflowStep}
                          className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Step</span>
                        </button>
                      </div>

                      {workflowStepsList.length === 0 ? (
                        <div className="text-center py-6 text-xs text-slate-500 italic">
                          No workflow steps configured. Click "Add Step" above.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {workflowStepsList.map((wf, idx) => {
                            const isDragging = draggedWorkflowStepIndex === idx;
                            return (
                              <div
                                key={idx}
                                draggable={true}
                                onDragStart={(e) => handleWorkflowStepDragStart(e, idx)}
                                onDragOver={(e) => handleWorkflowStepDragOver(e, idx)}
                                onDragEnd={handleWorkflowStepDragEnd}
                                className={`p-4 rounded-xl border transition-all cursor-grab active:cursor-grabbing select-none ${
                                  isDragging
                                    ? "opacity-40 scale-[0.98] border-dashed border-[#e31e24] bg-slate-500/5"
                                    : isDark ? "bg-slate-950/60 border-slate-850 hover:border-slate-800" : "bg-slate-50 border-slate-200 hover:border-slate-300"
                                } space-y-3`}
                              >
                                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/50 dark:border-slate-850" onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <div className="flex items-center gap-1.5">
                                    <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab active:cursor-grabbing" />
                                    <span className="text-xs font-mono text-cyan-500 font-extrabold">Step {wf.step}</span>
                                  </div>
                                  
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="text"
                                      placeholder="Icon name"
                                      value={wf.iconName}
                                      onChange={(e) => {
                                        const updated = [...workflowStepsList];
                                        updated[idx].iconName = e.target.value;
                                        setWorkflowStepsList(updated);
                                      }}
                                      className={`text-[10px] p-1 rounded border font-mono w-24 ${
                                        isDark ? "bg-slate-900 border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-600"
                                      }`}
                                      title="Lucide Icon (e.g. Compass, Plane, Heart)"
                                      draggable={false}
                                    />

                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => deleteWorkflowStep(idx)}
                                        className="p-1 text-red-500 hover:text-red-600 hover:bg-red-500/10 rounded transition-colors cursor-pointer"
                                        title="Delete Step"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                <div onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <label className="text-[9px] font-mono text-slate-400 block">Step Title</label>
                                  <input
                                    type="text"
                                    value={wf.title}
                                    onChange={(e) => {
                                      const updated = [...workflowStepsList];
                                      updated[idx].title = e.target.value;
                                      setWorkflowStepsList(updated);
                                    }}
                                    className={`w-full p-2 rounded border text-xs font-bold ${
                                      isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"
                                    }`}
                                    draggable={false}
                                  />
                                </div>

                                <div onDragStart={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                                  <label className="text-[9px] font-mono text-slate-400 block">Step Description</label>
                                  <textarea
                                    rows={2}
                                    value={wf.description}
                                    onChange={(e) => {
                                      const updated = [...workflowStepsList];
                                      updated[idx].description = e.target.value;
                                      setWorkflowStepsList(updated);
                                    }}
                                    className={`w-full p-2 rounded border text-xs ${
                                      isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-250 text-slate-900"
                                    }`}
                                    draggable={false}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-800">
                    <button
                      onClick={() => triggerSiteSetupSave("section", "services-workflow")}
                      disabled={isSaving}
                      className="px-6 py-2.5 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {buttonSuccess["site-setup-services-workflow"] ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Saved Successfully!</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>{isSaving ? "Saving..." : "Save Services & Workflow"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 12. OFFICE HOURS */}
            {selectedSiteSetupSection === "office-hours" && (
              <div className="space-y-6">
                <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-850" : "bg-white border-slate-205 shadow-sm"} space-y-4`}>
                  <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"} flex items-center gap-2`}>
                    <Clock className="w-4 h-4 text-[#e31e24]" />
                    <span>Office Hours Settings</span>
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Working Days (Range)</label>
                      <input
                        type="text"
                        value={officeDaysState}
                        onChange={(e) => setOfficeDaysState(e.target.value)}
                        placeholder="e.g. Sunday to Friday"
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Working Hours (Daily range)</label>
                      <input
                        type="text"
                        value={officeHoursState}
                        onChange={(e) => setOfficeHoursState(e.target.value)}
                        placeholder="e.g. 9:00 AM – 5:00 PM"
                        className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                        }`}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-800">
                    <button
                      onClick={() => triggerSiteSetupSave("section", "office-hours")}
                      disabled={isSaving}
                      className="px-6 py-2.5 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {buttonSuccess["site-setup-office-hours"] ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Saved Successfully!</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>{isSaving ? "Saving..." : "Save Office Hours"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MOBILE APPS MANAGEMENT */}
            {selectedSiteSetupSection === "mobile-apps" && (
              <div className="space-y-6 animate-fade-in">
                <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-850" : "bg-white border-slate-205 shadow-sm"} space-y-6`}>
                  <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-slate-800">
                    <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"} flex items-center gap-2`}>
                      <Smartphone className="w-4 h-4 text-[#e31e24]" />
                      <span>Mobile Application Manager</span>
                    </h3>
                    <span className="text-[10px] font-mono font-bold px-2.5 py-1 bg-amber-500/10 text-amber-500 rounded border border-amber-500/20 uppercase tracking-wider flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      Admin Lock Verified
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    Configure the download files or redirect URLs for the Android and iOS mobile applications. 
                    If neither a file nor a link is provided, visitors clicking the respective download buttons on the website will see an 
                    <strong className="text-amber-500"> "App Under Maintenance"</strong> popup. Note that uploading an application file 
                    will automatically clear any existing external link, and entering a link will clear any uploaded file.
                  </p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* ANDROID SETUP */}
                    <div className={`p-5 rounded-xl border ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-slate-50 border-slate-200"} space-y-4`}>
                      <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                        <div className="w-2 h-2 rounded-full bg-[#3DDC84]" /> {/* Android Green */}
                        <h4 className="text-xs font-bold uppercase tracking-wider">Android App Configuration</h4>
                      </div>

                      {/* Current Status Badge */}
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Active Source:</span>
                        <span className={`font-mono font-bold px-2 py-0.5 rounded text-[10px] uppercase ${
                          mobileAppsState.android?.type === "file" 
                            ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" 
                            : mobileAppsState.android?.type === "link"
                            ? "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                            : "bg-slate-500/10 text-slate-400 border border-slate-500/10"
                        }`}>
                          {mobileAppsState.android?.type === "file" ? "Uploaded File" : mobileAppsState.android?.type === "link" ? "External Link" : "Not Set (Under Maintenance)"}
                        </span>
                      </div>

                      {/* 1. App File Upload */}
                      <div className="space-y-2">
                        <label className="text-[10px] font-mono tracking-wider block text-slate-400">Option A: Upload App File (.apk)</label>
                        {mobileAppsState.android?.type === "file" && mobileAppsState.android?.fileUrl ? (
                          <div className="p-3 bg-emerald-500/5 rounded-lg border border-emerald-500/20 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <FileText className="w-4 h-4 text-emerald-500 shrink-0" />
                              <span className="text-xs font-mono font-semibold truncate text-slate-300">
                                {mobileAppsState.android?.fileName || "android-app.apk"}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setMobileAppsState({
                                  ...mobileAppsState,
                                  android: { type: "none", fileUrl: "", fileName: "", linkUrl: "" }
                                });
                                notifySuccess("Android app file cleared.");
                              }}
                              className="text-xs text-red-500 hover:underline font-bold"
                            >
                              Clear File
                            </button>
                          </div>
                        ) : (
                          <div>
                            <input
                              type="file"
                              accept=".apk"
                              disabled={mobileAppsState.android?.type === "link"}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(
                                    file,
                                    "apps",
                                    (path) => {
                                      setMobileAppsState({
                                        ...mobileAppsState,
                                        android: {
                                          type: "file",
                                          fileUrl: path,
                                          fileName: file.name,
                                          linkUrl: ""
                                        }
                                      });
                                    }
                                  );
                                }
                              }}
                              className="hidden"
                              id="android-app-file"
                            />
                            <label
                              htmlFor={mobileAppsState.android?.type === "link" ? undefined : "android-app-file"}
                              className={`w-full p-4 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${
                                mobileAppsState.android?.type === "link"
                                  ? "opacity-40 cursor-not-allowed bg-slate-900/10 border-slate-800"
                                  : "hover:bg-slate-500/5 border-slate-700 hover:border-slate-500"
                              }`}
                            >
                              <Upload className="w-6 h-6 text-slate-400" />
                              <span className="text-xs font-bold text-slate-300">Choose Android File (.apk)</span>
                              <span className="text-[10px] text-slate-500">Max size 50MB</span>
                            </label>
                            {mobileAppsState.android?.type === "link" && (
                              <p className="text-[10px] text-amber-500/80 mt-1">
                                * To upload a file, please clear the External Link first.
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Divider */}
                      <div className="flex items-center justify-center gap-3 py-1">
                        <div className="h-px bg-slate-200 dark:border-slate-800/60 grow" />
                        <span className="text-[9px] font-mono uppercase text-slate-500">OR</span>
                        <div className="h-px bg-slate-200 dark:border-slate-800/60 grow" />
                      </div>

                      {/* 2. App Link */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono tracking-wider block text-slate-400">Option B: External Play Store Link URL</label>
                        <input
                          type="url"
                          disabled={mobileAppsState.android?.type === "file"}
                          value={mobileAppsState.android?.linkUrl || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setMobileAppsState({
                              ...mobileAppsState,
                              android: {
                                type: val.trim() ? "link" : "none",
                                fileUrl: "",
                                fileName: "",
                                linkUrl: val
                              }
                            });
                          }}
                          placeholder="https://play.google.com/store/apps/details?id=..."
                          className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                            mobileAppsState.android?.type === "file"
                              ? "opacity-40 cursor-not-allowed bg-slate-900/20 border-slate-800"
                              : isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        />
                        {mobileAppsState.android?.type === "file" && (
                          <p className="text-[10px] text-amber-500/80 mt-1">
                            * To enter a link, please clear the uploaded file above first.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* IOS SETUP */}
                    <div className={`p-5 rounded-xl border ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-slate-50 border-slate-200"} space-y-4`}>
                      <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                        <div className="w-2 h-2 rounded-full bg-[#A3AAAE]" /> {/* Apple Gray */}
                        <h4 className="text-xs font-bold uppercase tracking-wider">iOS App Configuration</h4>
                      </div>

                      {/* Current Status Badge */}
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Active Source:</span>
                        <span className={`font-mono font-bold px-2 py-0.5 rounded text-[10px] uppercase ${
                          mobileAppsState.ios?.type === "file" 
                             ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" 
                             : mobileAppsState.ios?.type === "link"
                             ? "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                             : "bg-slate-500/10 text-slate-400 border border-slate-500/10"
                         }`}>
                           {mobileAppsState.ios?.type === "file" ? "Uploaded File" : mobileAppsState.ios?.type === "link" ? "External Link" : "Not Set (Under Maintenance)"}
                         </span>
                       </div>

                       {/* 1. App File Upload */}
                       <div className="space-y-2">
                         <label className="text-[10px] font-mono tracking-wider block text-slate-400">Option A: Upload App File (.ipa/.zip)</label>
                         {mobileAppsState.ios?.type === "file" && mobileAppsState.ios?.fileUrl ? (
                           <div className="p-3 bg-emerald-500/5 rounded-lg border border-emerald-500/20 flex items-center justify-between gap-3">
                             <div className="flex items-center gap-2 overflow-hidden">
                               <FileText className="w-4 h-4 text-emerald-500 shrink-0" />
                               <span className="text-xs font-mono font-semibold truncate text-slate-300">
                                 {mobileAppsState.ios?.fileName || "ios-app.ipa"}
                               </span>
                             </div>
                             <button
                               type="button"
                               onClick={() => {
                                 setMobileAppsState({
                                   ...mobileAppsState,
                                   ios: { type: "none", fileUrl: "", fileName: "", linkUrl: "" }
                                 });
                                 notifySuccess("iOS app file cleared.");
                               }}
                               className="text-xs text-red-500 hover:underline font-bold"
                             >
                               Clear File
                             </button>
                           </div>
                         ) : (
                           <div>
                             <input
                               type="file"
                               accept=".ipa,.zip"
                               disabled={mobileAppsState.ios?.type === "link"}
                               onChange={(e) => {
                                 const file = e.target.files?.[0];
                                 if (file) {
                                   handleImageUpload(
                                     file,
                                     "apps",
                                     (path) => {
                                       setMobileAppsState({
                                         ...mobileAppsState,
                                         ios: {
                                           type: "file",
                                           fileUrl: path,
                                           fileName: file.name,
                                           linkUrl: ""
                                         }
                                       });
                                     }
                                   );
                                 }
                               }}
                               className="hidden"
                               id="ios-app-file"
                             />
                             <label
                               htmlFor={mobileAppsState.ios?.type === "link" ? undefined : "ios-app-file"}
                               className={`w-full p-4 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${
                                 mobileAppsState.ios?.type === "link"
                                   ? "opacity-40 cursor-not-allowed bg-slate-900/10 border-slate-800"
                                   : "hover:bg-slate-500/5 border-slate-700 hover:border-slate-500"
                               }`}
                             >
                               <Upload className="w-6 h-6 text-slate-400" />
                               <span className="text-xs font-bold text-slate-300">Choose iOS File (.ipa/.zip)</span>
                               <span className="text-[10px] text-slate-500">Max size 50MB</span>
                             </label>
                             {mobileAppsState.ios?.type === "link" && (
                               <p className="text-[10px] text-amber-500/80 mt-1">
                                 * To upload a file, please clear the External Link first.
                               </p>
                             )}
                           </div>
                         )}
                       </div>

                       {/* Divider */}
                       <div className="flex items-center justify-center gap-3 py-1">
                         <div className="h-px bg-slate-200 dark:border-slate-800/60 grow" />
                         <span className="text-[9px] font-mono uppercase text-slate-500">OR</span>
                         <div className="h-px bg-slate-200 dark:border-slate-800/60 grow" />
                       </div>

                       {/* 2. App Link */}
                       <div className="space-y-1.5">
                         <label className="text-[10px] font-mono tracking-wider block text-slate-400">Option B: External App Store Link URL</label>
                         <input
                           type="url"
                           disabled={mobileAppsState.ios?.type === "file"}
                           value={mobileAppsState.ios?.linkUrl || ""}
                           onChange={(e) => {
                             const val = e.target.value;
                             setMobileAppsState({
                               ...mobileAppsState,
                               ios: {
                                 type: val.trim() ? "link" : "none",
                                 fileUrl: "",
                                 fileName: "",
                                 linkUrl: val
                               }
                             });
                           }}
                           placeholder="https://apps.apple.com/app/id..."
                           className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                             mobileAppsState.ios?.type === "file"
                               ? "opacity-40 cursor-not-allowed bg-slate-900/20 border-slate-800"
                               : isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                           }`}
                         />
                         {mobileAppsState.ios?.type === "file" && (
                           <p className="text-[10px] text-amber-500/80 mt-1">
                             * To enter a link, please clear the uploaded file above first.
                           </p>
                         )}
                       </div>
                     </div>
                   </div>

                   {/* Save button */}
                   <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-800">
                     <button
                       onClick={() => triggerSiteSetupSave("section", "mobile-apps")}
                       disabled={isSaving}
                       className="px-6 py-2.5 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                     >
                       {buttonSuccess["site-setup-mobile-apps"] ? (
                         <>
                           <Check className="w-4 h-4" />
                           <span>Saved Successfully!</span>
                         </>
                       ) : (
                         <>
                           <Save className="w-4 h-4" />
                           <span>{isSaving ? "Saving..." : "Save Configuration"}</span>
                         </>
                       )}
                     </button>
                   </div>
                 </div>
               </div>
             )}

             {/* 13. OUR BRANCHES */}
            {selectedSiteSetupSection === "branches" && (
              <div className="space-y-6 animate-fade-in">
                {editingBranch ? (
                  <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-850" : "bg-white border-slate-205 shadow-sm"} space-y-4`}>
                    <div className="flex items-center border-b pb-3 border-slate-800">
                      <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"} flex items-center gap-2`}>
                        <MapPin className="w-4 h-4 text-emerald-500" />
                        <span>{editingBranch.id ? "Edit Branch" : "Add New Branch"}</span>
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono tracking-wider block text-slate-400">Branch Name *</label>
                        <input
                          type="text"
                          value={editingBranch.name || ""}
                          onChange={(e) => setEditingBranch({ ...editingBranch, name: e.target.value })}
                          placeholder="e.g. Itahari Branch Office"
                          className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-emerald-500 ${
                            isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono tracking-wider block text-slate-400">Physical Address *</label>
                        <input
                          type="text"
                          value={editingBranch.address || ""}
                          onChange={(e) => setEditingBranch({ ...editingBranch, address: e.target.value })}
                          placeholder="e.g. Milan Chowk, Itahari-04, Sunsari, Nepal"
                          className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-emerald-500 ${
                            isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono tracking-wider block text-slate-400">Official Email</label>
                        <input
                          type="email"
                          value={editingBranch.email || ""}
                          onChange={(e) => setEditingBranch({ ...editingBranch, email: e.target.value })}
                          placeholder="e.g. itahari@asialink.com.np"
                          className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-emerald-500 ${
                            isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono tracking-wider block text-slate-400">Contact Number</label>
                        <input
                          type="text"
                          value={editingBranch.contactNo || ""}
                          onChange={(e) => setEditingBranch({ ...editingBranch, contactNo: e.target.value })}
                          placeholder="e.g. +977-25-580123"
                          className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-emerald-500 ${
                            isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono tracking-wider block text-slate-400">Contact Person Name</label>
                        <input
                          type="text"
                          value={editingBranch.contactPersonName || ""}
                          onChange={(e) => setEditingBranch({ ...editingBranch, contactPersonName: e.target.value })}
                          placeholder="e.g. Shyam Thapa"
                          className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-emerald-500 ${
                            isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono tracking-wider block text-slate-400">Contact Person Phone</label>
                        <input
                          type="text"
                          value={editingBranch.contactPersonPhone || ""}
                          onChange={(e) => setEditingBranch({ ...editingBranch, contactPersonPhone: e.target.value })}
                          placeholder="e.g. +977-9852033444"
                          className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-emerald-500 ${
                            isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        />
                      </div>

                      <div className="space-y-1.5 md:col-span-2">
                        <label className="text-[10px] font-mono tracking-wider block text-slate-400">Google Map URL / iframe Embed URL</label>
                        <input
                          type="text"
                          value={editingBranch.googleMapUrl || ""}
                          onChange={(e) => setEditingBranch({ ...editingBranch, googleMapUrl: e.target.value })}
                          placeholder="e.g. https://www.google.com/maps/embed?pb=..."
                          className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-emerald-500 ${
                            isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        />
                      </div>
                    </div>

                    {/* Photo upload for Contact Person */}
                    <div className="space-y-2 pt-2">
                      <label className="text-[10px] font-mono tracking-wider block text-slate-400">Contact Person Photo</label>
                      <div className="flex items-center gap-4">
                        <div className="w-28 h-28 rounded-2xl border border-slate-800 bg-slate-900/30 overflow-hidden flex items-center justify-center shadow-md shrink-0">
                          {editingBranch.contactPersonPhotoUrl ? (
                            <img
                              src={editingBranch.contactPersonPhotoUrl}
                              alt="Contact person preview"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="w-12 h-12 text-slate-500" />
                          )}
                        </div>
                        <div className="flex-1">
                          <input
                            type="file"
                            accept="image/*"
                            id="branch-person-photo"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleImageUpload(
                                  file, 
                                  "branches", 
                                  (path) => setEditingBranch(prev => ({ ...prev!, contactPersonPhotoUrl: path })),
                                  editingBranch?.contactPersonPhotoUrl
                                );
                              }
                            }}
                          />
                          <label
                            htmlFor="branch-person-photo"
                            className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-white font-semibold text-xs rounded-lg cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Choose Photo</span>
                          </label>
                          {editingBranch.contactPersonPhotoUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                const url = editingBranch.contactPersonPhotoUrl;
                                if (url) {
                                  if (tempFiles.includes(url)) {
                                    discardTempFiles([url]);
                                    setTempFiles(prev => prev.filter(p => p !== url));
                                  }
                                }
                                setEditingBranch(prev => ({ ...prev!, contactPersonPhotoUrl: undefined }));
                              }}
                              className="ml-2 px-3 py-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg text-xs font-bold cursor-pointer transition-colors animate-fadeIn"
                            >
                              Remove Photo
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t border-slate-800 gap-2">
                      <button
                        type="button"
                        onClick={saveBranch}
                        disabled={isSaving}
                        className="px-6 py-2 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        {isSaving ? "Saving..." : "Save Branch"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/10 border-slate-850" : "bg-white border-slate-205 shadow-sm"} space-y-4`}>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-3 border-slate-800">
                      <div className="space-y-0.5">
                        <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-900"} flex items-center gap-2`}>
                          <MapPin className="w-4 h-4 text-emerald-500" />
                          <span>Our Branches Settings</span>
                        </h3>
                        <p className="text-[10px] text-slate-400">
                          Add, edit, or delete dynamic physical branches of Asia Link Services across regional centers.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingBranch({})}
                        className="self-start sm:self-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Branch Office</span>
                      </button>
                    </div>

                    {/* Search & Filter */}
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input
                          type="text"
                          value={branchSearch}
                          onChange={(e) => setBranchSearch(e.target.value)}
                          placeholder="Search branches by name or address..."
                          className={`w-full pl-9 pr-4 py-2 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-emerald-500 ${
                            isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        />
                      </div>
                    </div>

                    {localBranches.length === 0 ? (
                      <div className="text-center py-8 text-slate-500 text-xs">
                        No branches defined in the database. Click 'Add Branch Office' above to create one.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="text-[10px] font-mono tracking-wide text-slate-500 flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5" />
                          <span>Drag and drop branch cards to reorder how they appear in the Company Profile Deck</span>
                        </div>
                        
                        <div className="grid grid-cols-1 gap-3">
                          {localBranches
                            .filter(b => {
                              const query = branchSearch.toLowerCase();
                              return (
                                b.name.toLowerCase().includes(query) ||
                                b.address.toLowerCase().includes(query)
                              );
                            })
                            .map((br, idx) => {
                              const originalIdx = localBranches.findIndex(b => b.id === br.id);
                              return (
                                <div
                                  key={br.id}
                                  draggable
                                  onDragStart={(e) => handleBranchDragStart(e, originalIdx)}
                                  onDragOver={(e) => handleBranchDragOver(e, originalIdx)}
                                  onDragEnd={handleBranchDragEnd}
                                  className={`p-4 rounded-xl border cursor-move transition-all duration-150 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                                    isDark
                                      ? "bg-slate-900/40 border-slate-800 hover:border-emerald-500/40 hover:bg-slate-900/60"
                                      : "bg-slate-50/50 border-slate-200 hover:border-[#e31e24]/40 hover:bg-slate-100/30"
                                  }`}
                                >
                                  <div className="flex items-start gap-3">
                                    <div className="text-slate-500 cursor-grab active:cursor-grabbing pt-1">
                                      <Menu className="w-4 h-4" />
                                    </div>
                                    <div className="space-y-1">
                                      <div className="flex items-center gap-2">
                                        <h4 className={`text-xs font-black ${isDark ? "text-white" : "text-slate-900"}`}>
                                          {br.name}
                                        </h4>
                                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                                          #{idx + 1}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-slate-400 flex items-center gap-1">
                                        <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                        <span>{br.address}</span>
                                      </p>
                                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500">
                                        {br.email && <span>Email: {br.email}</span>}
                                        {br.contactNo && <span>Tel: {br.contactNo}</span>}
                                        {br.contactPersonName && (
                                          <span className="text-emerald-500/80">
                                            Contact: {br.contactPersonName} ({br.contactPersonPhone})
                                          </span>
                                        )}
                                        {br.googleMapUrl && (
                                          <span className="text-cyan-500 font-semibold flex items-center gap-0.5">
                                            <span>●</span> Map Link Set
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 self-end sm:self-auto">
                                    <button
                                      type="button"
                                      onClick={() => setEditingBranch(br)}
                                      className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                                      title="Edit Branch"
                                    >
                                      <Edit className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (confirm(`Are you absolutely sure you want to delete branch "${br.name}"?`)) {
                                          deleteBranch(br.id);
                                        }
                                      }}
                                      className="p-1.5 hover:bg-red-950/40 rounded-lg text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                                      title="Delete Branch"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================================= */}
        {/* TAB 4: OUR TEAM LOGISTICS & PROFILES */}
        {/* ======================================= */}
        {activeTab === "team" && (
          <div className="space-y-6">
            {!editingMember ? (
              <div className="space-y-4">
                {/* CORPORATE TEAM GROUP PHOTO */}
                <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-900/30 border-slate-800" : "bg-white border-slate-200/90 shadow-xs"} space-y-4`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h4 className={`text-sm font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                        Corporate Team Group Photo
                      </h4>
                      <p className={`text-[11px] leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                        Upload a photo of your corporate team to display on the "Our Team" page.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    {/* Preview (4 cols) */}
                    <div className="md:col-span-4 flex flex-col items-center justify-center max-w-[320px] mx-auto w-full md:max-w-none">
                      <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-300/40 bg-slate-500/5 group shadow-xs">
                        {groupPhotoUrl ? (
                          <>
                            <img 
                              src={groupPhotoUrl} 
                              alt="Team group photo preview" 
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <span className="text-[10px] text-white font-mono bg-black/60 px-2 py-1 rounded">
                                Current Preview
                              </span>
                            </div>
                          </>
                        ) : (
                          <div className="flex flex-col items-center justify-center text-center p-4 h-full">
                            <Users className="w-8 h-8 text-slate-400 mb-1" />
                            <span className="text-[10px] text-slate-500 font-medium font-sans">No team photo uploaded yet</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Inputs & Uploader (8 cols) */}
                    <div className="md:col-span-8 space-y-3 flex flex-col justify-center">
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <label className={`inline-flex items-center justify-center gap-2 w-full p-2.5 rounded-xl border-2 border-dashed text-xs cursor-pointer transition-colors ${
                            isDark 
                              ? "border-slate-800 hover:border-red-500/40 bg-slate-900/40 text-slate-300 hover:bg-slate-900/60" 
                              : "border-slate-205 hover:border-[#e31e24]/40 bg-slate-50/50 text-slate-650 hover:bg-slate-100/50"
                          }`}>
                            <Upload className="w-4 h-4 text-[#e31e24]" />
                            <span>Upload Group Team Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, "ourteam", async (path) => {
                                    setGroupPhotoUrl(path);
                                    try {
                                      cleanupUnusedTempFiles(path);
                                      await onSaveCMS({ ...cmsData, teamPhotoUrl: path });
                                    } catch (err: any) {
                                      notifyError(`Failed to save team photo: ${err.message}`);
                                    }
                                  }, groupPhotoUrl);
                                }
                              }}
                            />
                          </label>
                        </div>
                        {groupPhotoUrl && (
                          <button
                            onClick={async () => {
                              const oldPhoto = groupPhotoUrl;
                              setGroupPhotoUrl("");
                              try {
                                if (oldPhoto) {
                                  discardTempFiles([oldPhoto]);
                                }
                                await onSaveCMS({ ...cmsData, teamPhotoUrl: "" });
                                notifySuccess("Group photo reference cleared.");
                              } catch (err: any) {
                                notifyError(`Failed to clear team photo: ${err.message}`);
                              }
                            }}
                            className="px-3 py-2.5 rounded-xl border border-red-500/25 text-red-500 hover:bg-red-500/10 text-xs font-semibold cursor-pointer shrink-0 transition-colors"
                            title="Clear Photo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Save Photo Button under its input form */}
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            cleanupUnusedTempFiles(groupPhotoUrl);
                            await onSaveCMS({ ...cmsData, teamPhotoUrl: groupPhotoUrl });
                            setIsSavedTeamPhoto(true);
                            notifySuccess("Team group photo saved successfully!");
                            setTimeout(() => setIsSavedTeamPhoto(false), 2000);
                          } catch (err: any) {
                            notifyError(`Failed to save team photo: ${err.message}`);
                          }
                        }}
                        className={`w-full py-2.5 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all duration-300 ${
                          isSavedTeamPhoto 
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white scale-102 animate-pulse"
                            : "bg-[#e31e24] hover:bg-red-600 text-white"
                        }`}
                      >
                        {isSavedTeamPhoto ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Photo Saved Successfully!</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4" />
                            <span>Save Photo</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* CHAIRMAN PROFILE & MESSAGE EDIT OPTION */}
                <div className={`p-5 rounded-2xl border ${isDark ? "bg-slate-900/30 border-slate-800" : "bg-white border-slate-200/90 shadow-xs"} space-y-4`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h4 className={`text-sm font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                        Chairman Profile & Message details
                      </h4>
                      <p className={`text-[11px] leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                        Modify the Chairman's profile info and official address.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                    {/* Portrait Photo preview & upload */}
                    <div className="md:col-span-4 flex flex-col items-center justify-start space-y-3 max-w-[240px] mx-auto w-full md:max-w-none">
                      <div className="w-full text-left">
                        <label className={`text-[10px] font-mono tracking-wider uppercase ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                          Portrait Photo
                        </label>
                      </div>
                      <div className="relative w-full aspect-[4/5] rounded-xl overflow-hidden border border-slate-300/40 bg-slate-500/5 group flex items-center justify-center shadow-xs">
                        {chairmanAvatarUrl ? (
                          <>
                            <img 
                              src={chairmanAvatarUrl} 
                              alt="Chairman portrait preview" 
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <span className="text-[10px] text-white font-mono bg-black/60 px-2 py-1 rounded">
                                Portrait Preview
                              </span>
                            </div>
                          </>
                        ) : (
                          <div className="flex flex-col items-center justify-center text-center p-4">
                            <Users className="w-8 h-8 text-slate-400 mb-1" />
                            <span className="text-[10px] text-slate-500 font-medium">No portrait uploaded</span>
                          </div>
                        )}
                      </div>

                      <div className="w-full space-y-2">
                        <label className={`inline-flex items-center justify-center gap-2 w-full p-2 rounded-xl border-2 border-dashed text-xs cursor-pointer transition-colors ${
                          isDark 
                            ? "border-slate-800 hover:border-[#e31e24]/40 bg-slate-900/40 text-slate-300 hover:bg-slate-900/60" 
                            : "border-slate-205 hover:border-[#e31e24]/40 bg-slate-50/50 text-slate-650 hover:bg-slate-100/50"
                        }`}>
                          <Upload className="w-3.5 h-3.5 text-[#e31e24]" />
                          <span>Upload Portrait</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleImageUpload(file, "chairman", (path) => {
                                  setChairmanAvatarUrl(path);
                                }, chairmanAvatarUrl);
                              }
                            }}
                          />
                        </label>
                        {chairmanAvatarUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              const url = chairmanAvatarUrl;
                              if (url) {
                                discardTempFiles([url]);
                                setTempFiles(prev => prev.filter(p => p !== url));
                              }
                              setChairmanAvatarUrl("");
                            }}
                            className="w-full py-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
                          >
                            Remove Portrait
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Form Fields & Paragraphs */}
                    <div className="md:col-span-8 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className={`text-[10px] font-mono tracking-wider uppercase ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                            Chairman Full Name
                          </label>
                          <input
                            type="text"
                            value={chairmanName}
                            onChange={(e) => setChairmanName(e.target.value)}
                            placeholder="e.g. Meelan Kattel"
                            className={`w-full p-2.5 rounded-xl border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                          />
                        </div>

                        <div className="space-y-1">
                          <label className={`text-[10px] font-mono tracking-wider uppercase ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                            Official Role / Title
                          </label>
                          <input
                            type="text"
                            value={chairmanTitle}
                            onChange={(e) => setChairmanTitle(e.target.value)}
                            placeholder="e.g. Founder & Chairman"
                            className={`w-full p-2.5 rounded-xl border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                          />
                        </div>

                        <div className="space-y-1">
                          <label className={`text-[10px] font-mono tracking-wider uppercase ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                            Email Address
                          </label>
                          <input
                            type="email"
                            value={chairmanEmail}
                            onChange={(e) => setChairmanEmail(e.target.value)}
                            placeholder="e.g. chairman@asialinkservices.com.np"
                            className={`w-full p-2.5 rounded-xl border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between items-center mb-1">
                            <label className={`text-[10px] font-mono tracking-wider uppercase ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                              Date of Birth (Confidential)
                            </label>
                            <button
                              type="button"
                              onClick={() => setIsManualChairmanDob(!isManualChairmanDob)}
                              className="text-[10px] text-cyan-500 hover:underline font-medium focus:outline-none"
                            >
                              {isManualChairmanDob ? "Use Selectors" : "Type Manually"}
                            </button>
                          </div>

                          {isManualChairmanDob ? (
                            <input
                              type="text"
                              value={chairmanDob}
                              onChange={(e) => setChairmanDob(e.target.value)}
                              placeholder="YYYY-MM-DD (e.g., 1995-08-25)"
                              className={`w-full p-2.5 rounded-xl border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                            />
                          ) : (
                            <div className="grid grid-cols-3 gap-2">
                              {/* Day select */}
                              <select
                                value={chairmanDobDay}
                                onChange={(e) => updateChairmanDob(chairmanDobYear, chairmanDobMonth, e.target.value)}
                                className={`w-full p-2.5 rounded-xl border text-xs outline-none ${
                                  isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                                }`}
                              >
                                <option value="">Day</option>
                                {daysList.map(d => (
                                  <option key={d} value={d}>{parseInt(d, 10)}</option>
                                ))}
                              </select>

                              {/* Month select */}
                              <select
                                value={chairmanDobMonth}
                                onChange={(e) => updateChairmanDob(chairmanDobYear, e.target.value, chairmanDobDay)}
                                className={`w-full p-2.5 rounded-xl border text-xs outline-none ${
                                  isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                                }`}
                              >
                                <option value="">Month</option>
                                {monthsList.map(m => (
                                  <option key={m.value} value={m.value}>{m.label}</option>
                                ))}
                              </select>

                              {/* Year select */}
                              <select
                                value={chairmanDobYear}
                                onChange={(e) => updateChairmanDob(e.target.value, chairmanDobMonth, chairmanDobDay)}
                                className={`w-full p-2.5 rounded-xl border text-xs outline-none ${
                                  isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                                }`}
                              >
                                <option value="">Year</option>
                                {yearsList.map(y => (
                                  <option key={y} value={y}>{y}</option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>

                        <div className="space-y-1">
                          <label className={`text-[10px] font-mono tracking-wider uppercase ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                            Message Salutation
                          </label>
                          <input
                            type="text"
                            value={chairmanSalutation}
                            onChange={(e) => setChairmanSalutation(e.target.value)}
                            placeholder="e.g. Namaste & Warm Greetings from Nepal,"
                            className={`w-full p-2.5 rounded-xl border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className={`text-[10px] font-mono tracking-wider uppercase ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                            Official Address / Message Paragraphs
                          </label>
                          <span className="text-[9px] text-slate-500 italic">Separate paragraphs with empty line</span>
                        </div>
                        <textarea
                          rows={6}
                          value={chairmanParagraphs}
                          onChange={(e) => setChairmanParagraphs(e.target.value)}
                          placeholder="Type or paste the paragraphs of the official address here..."
                          className={`w-full p-3 rounded-xl border text-xs outline-none font-sans leading-relaxed ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                        />
                      </div>

                      {/* Save Chairman Details button under its input form */}
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const updatedChairman = {
                                ...cmsData.chairmanMessage,
                                name: chairmanName,
                                title: chairmanTitle,
                                email: chairmanEmail,
                                dob: chairmanDob,
                                mobile: "",
                                avatarUrl: chairmanAvatarUrl,
                                salutation: chairmanSalutation,
                                paragraphs: chairmanParagraphs.split("\n").map(p => p.trim()).filter(p => p.length > 0)
                              };
                              cleanupUnusedTempFiles(chairmanAvatarUrl);
                              await onSaveCMS({
                                ...cmsData,
                                chairmanMessage: updatedChairman
                              });
                              setIsSavedChairman(true);
                              notifySuccess("Chairman details and address updated successfully!");
                              setTimeout(() => setIsSavedChairman(false), 2000);
                            } catch (err: any) {
                              notifyError(`Failed to save chairman details: ${err.message}`);
                            }
                          }}
                          className={`w-full py-2.5 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all duration-300 ${
                            isSavedChairman 
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white scale-102 animate-pulse"
                              : "bg-[#e31e24] hover:bg-red-600 text-white"
                          }`}
                        >
                          {isSavedChairman ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Chairman Details Saved Successfully!</span>
                            </>
                          ) : (
                            <>
                              <Save className="w-4 h-4" />
                              <span>Save Chairman Details</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center bg-slate-500/5 p-4 rounded-xl">
                  <span className={`text-xs font-bold ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                    Managing {localTeamMembers.length} executive staff profiles
                  </span>
                  <button
                    onClick={() => setEditingMember({})}
                    className="px-4 py-2 bg-[#e31e24] hover:bg-red-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Member Details</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {localTeamMembers.map((member, index) => {
                    const isDragging = draggedMemberIndex === index;
                    return (
                      <div 
                        key={member.id} 
                        draggable={true}
                        onDragStart={(e) => handleMemberDragStart(e, index)}
                        onDragOver={(e) => handleMemberDragOver(e, index)}
                        onDragEnd={handleMemberDragEnd}
                        className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all cursor-grab active:cursor-grabbing select-none ${
                          isDragging
                            ? isDark
                              ? "bg-slate-900/60 border-dashed border-red-500/50 scale-[0.98] opacity-50"
                              : "bg-slate-50 border-dashed border-red-500/50 scale-[0.98] opacity-50"
                            : isDark
                              ? "bg-slate-900/20 border-slate-905 hover:bg-slate-950 hover:border-slate-800"
                              : "bg-white border-slate-150 shadow-xs hover:bg-slate-50 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-3 w-full sm:w-auto">
                          {/* Drag handle */}
                          <div className={`p-1 rounded cursor-grab shrink-0 ${isDark ? "text-slate-600 hover:text-slate-400" : "text-slate-300 hover:text-slate-500"}`}>
                            <GripVertical className="w-4 h-4 shrink-0" />
                          </div>

                          {member.photoUrl ? (
                            <img src={member.photoUrl} alt={member.name} className="w-12 h-12 rounded-full object-cover border shrink-0 shadow-xs" />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-extrabold text-xs shrink-0 shadow-xs">
                              {(member.name || "").split(" ").filter(Boolean).map(n => n[0] || "").join("")}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <h4 className={`text-xs font-bold truncate ${isDark ? "text-white" : "text-slate-900"}`}>{member.name}</h4>
                            <div className="mt-1 flex flex-wrap gap-1">
                              <span className="px-2 py-0.5 rounded-md text-[9px] font-mono font-semibold bg-cyan-500/10 text-cyan-500 border border-cyan-500/20 uppercase tracking-wider">
                                {member.role}
                              </span>
                              {member.dob && (
                                <span className="px-2 py-0.5 rounded-md text-[9px] font-mono font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20 tracking-wider">
                                  DOB (Private): {member.dob}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 justify-end w-full sm:w-auto border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 dark:border-slate-800">
                          <button
                            onClick={() => setEditingMember(member)}
                            className={`p-2 rounded-lg border transition-colors cursor-pointer flex items-center gap-1 text-xs ${
                              isDark ? "border-slate-800 text-slate-300 hover:bg-slate-850" : "border-slate-250 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span className="sm:hidden font-medium">Edit Details</span>
                          </button>
                          <button
                            onClick={() => setDeleteConfirm({ type: "member", id: member.id, title: member.name })}
                            className="p-2 rounded-lg border border-red-500/20 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer flex items-center gap-1 text-xs"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="sm:hidden font-medium">Remove</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className={`p-6 rounded-2xl border space-y-6 ${isDark ? "bg-slate-900/40 border-slate-800/80" : "bg-slate-50/50 border-slate-205"}`}>
                <h4 className={`text-sm font-bold uppercase tracking-wider ${isDark ? "text-white" : "text-slate-900"}`}>
                  {editingMember.id ? "Edit Team Executive Details" : "Induct New Executive Council Member"}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Full Name *</label>
                    <input
                      type="text"
                      value={editingMember.name || ""}
                      onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                      placeholder="e.g. Meelan Kattel"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Designated Role *</label>
                    <input
                      type="text"
                      value={editingMember.role || ""}
                      onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value })}
                      placeholder="e.g. Managing Director or Operations Manager"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Email Address</label>
                    <input
                      type="email"
                      value={editingMember.email || ""}
                      onChange={(e) => setEditingMember({ ...editingMember, email: e.target.value })}
                      placeholder="e.g. contact@asialinkservices.com"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Phone Number</label>
                    <input
                      type="text"
                      value={editingMember.phone || ""}
                      onChange={(e) => setEditingMember({ ...editingMember, phone: e.target.value })}
                      placeholder="e.g. +977-1-4400000"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center mb-1">
                      <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Date of Birth (Confidential)</label>
                      <button
                        type="button"
                        onClick={() => setIsManualMemberDob(!isManualMemberDob)}
                        className="text-[10px] text-cyan-500 hover:underline font-medium focus:outline-none"
                      >
                        {isManualMemberDob ? "Use Selectors" : "Type Manually"}
                      </button>
                    </div>

                    {isManualMemberDob ? (
                      <input
                        type="text"
                        value={editingMember.dob || ""}
                        onChange={(e) => setEditingMember({ ...editingMember, dob: e.target.value })}
                        placeholder="YYYY-MM-DD (e.g., 1995-08-25)"
                        className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                      />
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {/* Day select */}
                        <select
                          value={memberDobDay}
                          onChange={(e) => updateMemberDob(memberDobYear, memberDobMonth, e.target.value)}
                          className={`w-full p-2.5 rounded-lg border text-xs outline-none ${
                            isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        >
                          <option value="">Day</option>
                          {daysList.map(d => (
                            <option key={d} value={d}>{parseInt(d, 10)}</option>
                          ))}
                        </select>

                        {/* Month select */}
                        <select
                          value={memberDobMonth}
                          onChange={(e) => updateMemberDob(memberDobYear, e.target.value, memberDobDay)}
                          className={`w-full p-2.5 rounded-lg border text-xs outline-none ${
                            isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        >
                          <option value="">Month</option>
                          {monthsList.map(m => (
                            <option key={m.value} value={m.value}>{m.label}</option>
                          ))}
                        </select>

                        {/* Year select */}
                        <select
                          value={memberDobYear}
                          onChange={(e) => updateMemberDob(e.target.value, memberDobMonth, memberDobDay)}
                          className={`w-full p-2.5 rounded-lg border text-xs outline-none ${
                            isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                          }`}
                        >
                          <option value="">Year</option>
                          {yearsList.map(y => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Attach Member Photo</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleImageUpload(
                              file, 
                              "team", 
                              (p) => setEditingMember({ ...editingMember, photoUrl: p }),
                              editingMember.photoUrl
                            );
                          }
                        }}
                        className="hidden"
                        id="member-photo-input"
                      />
                      <label
                        htmlFor="member-photo-input"
                        className="px-4 py-2.5 border rounded-lg hover:bg-slate-500/5 cursor-pointer text-xs font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <Upload className="w-4 h-4 text-emerald-500" />
                        <span>Upload Photograph</span>
                      </label>
                      {editingMember.photoUrl && (
                        <div className="flex items-center gap-2">
                          <img src={editingMember.photoUrl} alt="Photo Preview" className="w-10 h-10 object-cover rounded-lg border border-slate-500/20" />
                          <button
                            type="button"
                            onClick={() => {
                              const url = editingMember.photoUrl;
                              if (url) {
                                if (tempFiles.includes(url)) {
                                  discardTempFiles([url]);
                                  setTempFiles(prev => prev.filter(p => p !== url));
                                }
                              }
                              setEditingMember({ ...editingMember, photoUrl: "" });
                            }}
                            className="px-2 py-1 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-705"}`}>Short description of executive background *</label>
                    <textarea
                      rows={3}
                      value={editingMember.shortDescription || ""}
                      onChange={(e) => setEditingMember({ ...editingMember, shortDescription: e.target.value })}
                      placeholder="Strategic head driving operations with 20+ years of human resource credentials..."
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none ${isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"}`}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 border-t pt-4 border-slate-500/10">
                  <button
                    onClick={saveMember}
                    disabled={isSaving}
                    className={`px-5 py-2.5 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md transition-all duration-300 ${
                      buttonSuccess["team"] 
                        ? "bg-emerald-600 hover:bg-emerald-700" 
                        : "bg-[#e31e24] hover:bg-red-650"
                    }`}
                  >
                    {buttonSuccess["team"] ? (
                      <motion.div 
                        initial={{ scale: 0.5, opacity: 0 }} 
                        animate={{ scale: 1, opacity: 1 }} 
                        className="flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>Success !</span>
                      </motion.div>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>{isSaving ? "Enlisting..." : "Induct Member"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================= */}
        {/* TAB 5: COMPANY PROFILE PDF MANAGEMENT */}
        {/* ======================================= */}
        {activeTab === "pdf" && (
          <div className="space-y-6 text-center max-w-lg mx-auto py-8">
            {cmsData.profilePdfUploaded ? (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-6 rounded-2xl border ${
                  isDark ? "bg-emerald-950/20 border-emerald-500/30" : "bg-emerald-50/50 border-emerald-200"
                } text-center space-y-6`}
              >
                {/* Visual Header */}
                <div className="flex flex-col items-center gap-3">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/20">
                      <FileText className="w-8 h-8" />
                    </div>
                    {/* Pulsing indicator */}
                    <span className="absolute -top-1 -right-1 flex h-4 w-4">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white dark:border-slate-900"></span>
                    </span>
                  </div>
                  <div>
                    <h3 className={`text-lg font-extrabold ${isDark ? "text-white" : "text-slate-950"}`}>
                      Live Profile Active
                    </h3>
                    <p className="text-xs text-emerald-500 font-medium">
                      The document is live and downloadable by clients site-wide
                    </p>
                  </div>
                </div>

                {/* File details box */}
                <div className={`p-4 rounded-xl text-left border ${
                  isDark ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-100"
                } space-y-3`}>
                  <div className="flex items-start gap-3">
                    <FileText className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs font-bold truncate ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                        Asia Link Services Company Profile.pdf
                      </p>
                      <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                        Target Action: /public/Asia Link Services Company Profile.pdf
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                    <a
                      href="/Asia Link Services Company Profile.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-semibold text-sky-500 hover:underline inline-flex items-center gap-1"
                    >
                      <span>Preview Document</span>
                    </a>
                    <span className="text-slate-300 dark:text-slate-700">|</span>
                    <a
                      href="/Asia Link Services Company Profile.pdf"
                      download="Asia_Link_Services_Company_Profile.pdf"
                      className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:underline"
                    >
                      Download File
                    </a>
                  </div>
                </div>

                {/* Actions container: Delete & Replace side-by-side */}
                <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                  {/* Replace Trigger Button */}
                  <div className="w-full sm:flex-1">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handlePdfUpload(file);
                        }
                      }}
                      className="hidden"
                      id="replace-pdf-uploader"
                      disabled={pdfUploading || pdfDeleting}
                    />
                    <label
                      htmlFor="replace-pdf-uploader"
                      className={`w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-xs rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md active:scale-95 ${
                        pdfUploading || pdfDeleting ? "opacity-50 pointer-events-none" : ""
                      }`}
                    >
                      {pdfUploading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Replacing...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Replace Profile PDF</span>
                        </>
                      )}
                    </label>
                  </div>

                  {/* Delete Button */}
                  <button
                    onClick={handlePdfDelete}
                    disabled={pdfUploading || pdfDeleting}
                    className={`w-full sm:flex-1 py-2.5 px-4 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/20 hover:border-transparent font-extrabold text-xs rounded-xl inline-flex items-center justify-center gap-2 transition-all active:scale-95 ${
                      pdfUploading || pdfDeleting ? "opacity-50 pointer-events-none" : ""
                    }`}
                  >
                    {pdfDeleting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Deleting...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Document</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Error message slot if any */}
                {pdfUploadErrorMsg && (
                  <p className="text-xs text-rose-500 font-semibold mt-2">
                    {pdfUploadErrorMsg}
                  </p>
                )}
              </motion.div>
            ) : (
              // Default/Idle Upload Form
              <div className="space-y-6">
                {/* Animated Status Indicator Container */}
                <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                  {pdfUploadStatus === "idle" && (
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 200, damping: 15 }}
                      className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg ${
                        isDark ? "bg-red-500/10 text-[#e31e24] border border-red-500/20" : "bg-red-55 text-[#e31e24] border border-red-100"
                      }`}
                    >
                      <FileText className="w-8 h-8" />
                    </motion.div>
                  )}

                  {pdfUploadStatus === "uploading" && (
                    <div className="relative w-20 h-20 flex items-center justify-center">
                      {/* Rotating Circular Ring */}
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                        className="absolute inset-0 rounded-full border-4 border-dashed border-red-500/40 border-t-[#e31e24]"
                      />
                      {/* Pulsing Core */}
                      <motion.div
                        animate={{ scale: [0.9, 1.1, 0.9], opacity: [0.7, 1, 0.7] }}
                        transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }}
                        className={`w-12 h-12 rounded-full flex items-center justify-center shadow-md ${
                          isDark ? "bg-red-950 text-red-400" : "bg-red-100 text-red-600"
                        }`}
                      >
                        <Upload className="w-5 h-5" />
                      </motion.div>
                    </div>
                  )}

                  {pdfUploadStatus === "success" && (
                    <div className="relative flex items-center justify-center">
                      {/* Success Radial Waves */}
                      <motion.div
                        initial={{ scale: 0.6, opacity: 0.5 }}
                        animate={{ scale: 1.4, opacity: 0 }}
                        transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
                        className="absolute w-20 h-20 rounded-full bg-emerald-500/20"
                      />
                      <motion.div
                        initial={{ scale: 0.6, opacity: 0.5 }}
                        animate={{ scale: 1.8, opacity: 0 }}
                        transition={{ duration: 1.2, delay: 0.4, repeat: Infinity, ease: "easeOut" }}
                        className="absolute w-20 h-20 rounded-full bg-emerald-500/10"
                      />
                      {/* main Checkmark Box */}
                      <motion.div
                        initial={{ scale: 0.3, rotate: -45, opacity: 0 }}
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 300, damping: 15 }}
                        className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 relative z-10"
                      >
                        <Check className="w-8 h-8 stroke-[3]" />
                      </motion.div>
                    </div>
                  )}

                  {pdfUploadStatus === "error" && (
                    <motion.div
                      initial={{ scale: 0.5, x: 0 }}
                      animate={{ 
                        scale: 1,
                        x: [0, -6, 6, -6, 6, 0]
                      }}
                      transition={{ 
                        scale: { type: "spring", stiffness: 300, damping: 15 },
                        x: { duration: 0.4, delay: 0.2, ease: "easeInOut" }
                      }}
                      className="w-16 h-16 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/25"
                    >
                      <AlertCircle className="w-8 h-8 stroke-[2.5]" />
                    </motion.div>
                  )}
                </div>
                
                <div className="space-y-2">
                  <h3 className={`text-base font-extrabold ${isDark ? "text-white" : "text-slate-950"}`}>
                    {pdfUploadStatus === "idle" && "Upload Corporate Profile PDF"}
                    {pdfUploadStatus === "uploading" && "Uploading Document..."}
                    {pdfUploadStatus === "success" && "Document Synced Successfully!"}
                    {pdfUploadStatus === "error" && "Document Upload Failed"}
                  </h3>
                  <p className={`text-xs max-w-sm mx-auto ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                    {pdfUploadStatus === "idle" && (
                      <>Replacing this document will instantly delete the previous and overwrite <strong>"Asia Link Services Company Profile.pdf"</strong> on the workspace filesystem.</>
                    )}
                    {pdfUploadStatus === "uploading" && (
                      <>Storing PDF chunks, deleting the stale document on disk, and synchronizing with your live web views. Please wait.</>
                    )}
                    {pdfUploadStatus === "success" && (
                      <span className="text-emerald-500 font-bold">The new company profile is now active site-wide. Web clients will receive updates instantly.</span>
                    )}
                    {pdfUploadStatus === "error" && (
                      <span className="text-rose-500 font-bold">{pdfUploadErrorMsg || "The upload could not be completed. Please ensure you chose a valid .pdf file."}</span>
                    )}
                  </p>
                </div>

                <div className={`p-6 rounded-2xl border transition-all duration-300 ${
                  pdfUploadStatus === "success" 
                    ? "bg-emerald-500/5 border-emerald-500/20" 
                    : pdfUploadStatus === "error"
                      ? "bg-rose-500/5 border-rose-500/20"
                      : isDark 
                        ? "bg-slate-900/10 border-slate-900" 
                        : "bg-slate-50 border-slate-205"
                } space-y-4`}>
                  
                  {/* Dynamic Progress Loader while uploading */}
                  {pdfUploadStatus === "uploading" && (
                    <div className="w-full space-y-2">
                      <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: "0%" }}
                          animate={{ width: "95%" }}
                          transition={{ duration: 15, ease: "easeOut" }}
                          className="h-full bg-gradient-to-r from-red-500 to-amber-500"
                        />
                      </div>
                      <div className="flex justify-between text-[9px] font-mono text-slate-400">
                        <span>Encoding & Uploading</span>
                        <span className="animate-pulse">Processing...</span>
                      </div>
                    </div>
                  )}

                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handlePdfUpload(file);
                      }
                    }}
                    className="hidden"
                    id="profile-pdf-uploader"
                    disabled={pdfUploading}
                  />
                  <label
                    htmlFor="profile-pdf-uploader"
                    className={`px-8 py-3 bg-[#e31e24] hover:bg-red-600 text-white font-extrabold text-xs rounded-xl inline-flex items-center gap-2 cursor-pointer transition-all shadow-md active:scale-95 ${
                      pdfUploading ? "opacity-50 pointer-events-none" : ""
                    }`}
                  >
                    <Upload className="w-4 h-4" />
                    <span>
                      {pdfUploadStatus === "idle" && "Select & Replace PDF Document"}
                      {pdfUploadStatus === "uploading" && "Syncing New PDF File..."}
                      {pdfUploadStatus === "success" && "Upload Another PDF Document"}
                      {pdfUploadStatus === "error" && "Try Uploading Again"}
                    </span>
                  </label>

                  <div className="text-[10px] font-mono text-slate-405">
                    Target Action: /public/Asia Link Services Company Profile.pdf
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================= */}
        {/* TAB 8: GALLERY & STORY MANAGEMENT */}
        {/* ======================================= */}
        {activeTab === "gallery" && (
          <div className="space-y-6 w-full py-2">

            {/* List and form wrapper */}
            {editingGalleryItem ? (
              <div className={`p-6 rounded-3xl border ${
                isDark ? "bg-slate-950 border-slate-850" : "bg-white border-slate-205"
              } space-y-6`}>
                <div className="flex items-center pb-4 border-b border-dashed border-slate-800">
                  <h3 className={`text-sm font-extrabold flex items-center gap-2 ${isDark ? "text-white" : "text-slate-900"}`}>
                    <Image className="w-4 h-4 text-cyan-400" />
                    <span>{editingGalleryItem.id ? "Edit Gallery Item" : "Upload New Gallery Item"}</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left panel: Info */}
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Story Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Skills Certification Seminar"
                        value={editingGalleryItem.title || ""}
                        onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, title: e.target.value })}
                        className={`w-full p-3 rounded-xl border text-xs focus:ring-1 focus:ring-cyan-500 outline-none ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-slate-50 border-slate-200 text-slate-950"
                        }`}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>YouTube Video Link (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                        value={editingGalleryItem.youtubeUrl || ""}
                        onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, youtubeUrl: e.target.value })}
                        className={`w-full p-3 rounded-xl border text-xs focus:ring-1 focus:ring-cyan-500 outline-none ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-slate-50 border-slate-200 text-slate-950"
                        }`}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Story / Description Text</label>
                      <textarea
                        rows={5}
                        placeholder="Write a descriptive story or paragraph about this event..."
                        value={editingGalleryItem.description || ""}
                        onChange={(e) => setEditingGalleryItem({ ...editingGalleryItem, description: e.target.value })}
                        className={`w-full p-3 rounded-xl border text-xs focus:ring-1 focus:ring-cyan-500 outline-none ${
                          isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-slate-50 border-slate-200 text-slate-950"
                        }`}
                      />
                    </div>
                  </div>

                  {/* Right panel: Image uploader */}
                  <div className="space-y-4">
                    <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>Story Image Upload</label>
                    
                    <div className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                      isDark ? "border-slate-800 bg-slate-900/10 hover:border-slate-700" : "border-slate-300 bg-slate-50 hover:border-slate-400"
                    } relative`}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleImageUpload(file, "gallery", (path) => {
                              setEditingGalleryItem({ ...editingGalleryItem, imageUrl: path });
                            }, editingGalleryItem.imageUrl);
                          }
                        }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      
                      {editingGalleryItem.imageUrl ? (
                        <div className="space-y-3">
                          <img
                            src={editingGalleryItem.imageUrl}
                            alt="Preview"
                            className="w-full max-h-[160px] object-cover rounded-xl border border-slate-850"
                            referrerPolicy="no-referrer"
                          />
                          <p className="text-[10px] font-mono text-cyan-400 break-all">{editingGalleryItem.imageUrl}</p>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const url = editingGalleryItem.imageUrl;
                              if (url) {
                                if (tempFiles.includes(url)) {
                                  discardTempFiles([url]);
                                  setTempFiles(prev => prev.filter(p => p !== url));
                                }
                              }
                              setEditingGalleryItem({ ...editingGalleryItem, imageUrl: "" });
                            }}
                            className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white font-extrabold text-[9px] uppercase rounded-md transition-colors"
                          >
                            Remove Image
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2 py-4">
                          <Upload className="w-8 h-8 text-slate-500 mx-auto" />
                          <p className="text-xs font-bold text-slate-300">Drag & Drop or Click to Upload Image</p>
                          <p className="text-[10px] text-slate-500">Supports PNG, JPG, or WEBP. Root path: /src/images</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-dashed border-slate-800">
                  <button
                    type="button"
                    disabled={isSaving || !editingGalleryItem.title || (!editingGalleryItem.imageUrl && !editingGalleryItem.youtubeUrl) || !editingGalleryItem.description}
                    onClick={() => saveGalleryItem(editingGalleryItem)}
                    className={`px-6 py-2.5 text-white text-xs font-bold rounded-xl transition-all shadow-md duration-300 disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer ${
                      buttonSuccess["gallery"] 
                        ? "bg-emerald-600 hover:bg-emerald-700" 
                        : "bg-cyan-600 hover:bg-cyan-700"
                    }`}
                  >
                    {buttonSuccess["gallery"] ? (
                      <motion.div 
                        initial={{ scale: 0.5, opacity: 0 }} 
                        animate={{ scale: 1, opacity: 1 }} 
                        className="flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>Success !</span>
                      </motion.div>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>{isSaving ? "Saving..." : "Save Gallery Item"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              // List View
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className={`text-xs font-extrabold ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                    Active Gallery Records ({localGallery.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingGalleryItem({ title: "", description: "", imageUrl: "" })}
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition-all shadow-md"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Upload New Record</span>
                  </button>
                </div>

                {/* Gallery Search Box */}
                <div className="flex items-center gap-3 bg-slate-500/5 p-3 rounded-xl border border-slate-500/10">
                  <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
                  <input
                    type="text"
                    value={gallerySearch}
                    onChange={(e) => setGallerySearch(e.target.value)}
                    placeholder="Search gallery stories by title or description keywords..."
                    className={`w-full bg-transparent border-none text-xs outline-none ${
                      isDark ? "text-white placeholder-slate-500" : "text-slate-900 placeholder-slate-400"
                    }`}
                  />
                  {gallerySearch && (
                    <button
                      type="button"
                      onClick={() => setGallerySearch("")}
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-500/10 text-slate-400 hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {(() => {
                  const filteredGallery = localGallery.filter(item => {
                    if (!gallerySearch) return true;
                    const query = gallerySearch.toLowerCase();
                    return (
                      item.title?.toLowerCase().includes(query) ||
                      item.description?.toLowerCase().includes(query)
                    );
                  });

                  const totalPages = Math.ceil(filteredGallery.length / galleryPerPage) || 1;
                  const currentGalleryPage = Math.min(galleryPage, totalPages);
                  const startIndex = (currentGalleryPage - 1) * galleryPerPage;
                  const paginatedGallery = filteredGallery.slice(startIndex, startIndex + galleryPerPage);

                  return (
                    <>
                      {paginatedGallery.length > 0 ? (
                        <>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {paginatedGallery.map((item) => {
                              // Find original index in localGallery to keep drag and drop working when not searching
                              const originalIndex = localGallery.findIndex(g => g.id === item.id);
                              const isDragging = draggedGalleryIndex === originalIndex && originalIndex !== -1;
                              return (
                                <div
                                  key={item.id}
                                  draggable={!gallerySearch}
                                  onDragStart={(e) => originalIndex !== -1 && handleGalleryDragStart(e, originalIndex)}
                                  onDragOver={(e) => originalIndex !== -1 && handleGalleryDragOver(e, originalIndex)}
                                  onDragEnd={handleGalleryDragEnd}
                                  className={`p-4 rounded-2xl border flex gap-4 items-start transition-all select-none ${
                                    !gallerySearch ? "cursor-grab active:cursor-grabbing" : ""
                                  } ${
                                    isDragging
                                      ? isDark
                                        ? "bg-slate-900/60 border-dashed border-cyan-500/50 scale-[0.98] opacity-50"
                                        : "bg-slate-50 border-dashed border-cyan-500/50 scale-[0.98] opacity-50"
                                      : isDark
                                        ? "bg-slate-900/30 border-slate-850 hover:bg-slate-900/50 hover:border-slate-800"
                                        : "bg-white border-slate-205 shadow-sm hover:bg-slate-50 hover:border-slate-300"
                                  }`}
                                >
                                  <div className="flex items-center gap-1 shrink-0 self-center">
                                    <div className={`p-1 rounded ${!gallerySearch ? "cursor-grab" : "opacity-30"} ${isDark ? "text-slate-600 hover:text-slate-400" : "text-slate-300 hover:text-slate-500"}`}>
                                      <GripVertical className="w-4 h-4" />
                                    </div>
                                  </div>
                                  <img
                                    src={item.imageUrl}
                                    alt={item.title}
                                    className="w-20 h-20 object-cover rounded-xl border border-slate-800 shrink-0 pointer-events-none"
                                    referrerPolicy="no-referrer"
                                  />
                                  <div className="flex-1 min-w-0 space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[10px] font-mono text-cyan-400">Order: {item.order}</span>
                                      <div className="flex gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => setEditingGalleryItem(item)}
                                          className={`p-1.5 rounded-lg border hover:scale-105 transition-all cursor-pointer ${
                                            isDark ? "border-slate-800 hover:bg-slate-800 text-slate-300" : "border-slate-200 hover:bg-slate-50 text-slate-600"
                                          }`}
                                          title="Edit Item"
                                        >
                                          <Edit className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setDeleteConfirm({ type: "gallery" as any, id: item.id, title: item.title })}
                                          className="p-1.5 rounded-lg border border-red-500/20 hover:bg-red-500/10 hover:scale-105 transition-all text-red-400 cursor-pointer"
                                          title="Delete Item"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                    <h4 className={`text-xs font-extrabold truncate ${isDark ? "text-white" : "text-slate-900"}`}>{item.title}</h4>
                                    <p className={`text-[11px] line-clamp-2 leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                                      {item.description}
                                    </p>
                                    {item.youtubeUrl && (
                                      <div className="text-[9px] font-mono text-cyan-400 truncate flex items-center gap-1 bg-cyan-500/5 p-1 rounded">
                                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />
                                        <span>YouTube Linked</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* Pagination Controls */}
                          {totalPages > 1 && (
                            <div className="flex items-center justify-between pt-6 border-t border-dashed border-slate-500/10 mt-6">
                              <button
                                type="button"
                                disabled={currentGalleryPage === 1}
                                onClick={() => setGalleryPage(prev => Math.max(prev - 1, 1))}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                  currentGalleryPage === 1
                                    ? "opacity-40 cursor-not-allowed"
                                    : isDark
                                      ? "bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800"
                                      : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-xs"
                                }`}
                              >
                                <ChevronLeft className="w-4 h-4" />
                                <span>Previous</span>
                              </button>
                              <span className="text-xs font-mono text-slate-500">
                                Page {currentGalleryPage} of {totalPages}
                              </span>
                              <button
                                type="button"
                                disabled={currentGalleryPage === totalPages}
                                onClick={() => setGalleryPage(prev => Math.min(prev + 1, totalPages))}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                  currentGalleryPage === totalPages
                                    ? "opacity-40 cursor-not-allowed"
                                    : isDark
                                      ? "bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800"
                                      : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-xs"
                                }`}
                              >
                                <span>Next</span>
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className={`p-12 rounded-2xl border text-center ${
                          isDark ? "bg-slate-900/10 border-slate-850" : "bg-slate-50 border-slate-205"
                        }`}>
                          <Image className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                          <p className="text-xs text-slate-400">
                            {gallerySearch 
                              ? "No gallery milestones match your search query." 
                              : "No gallery milestones found on disk. Click the button above to upload your first story!"}
                          </p>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* ======================================= */}
        {/* TAB 6: ROOT CONTROL SETTINGS */}
        {/* ======================================= */}
        {activeTab === "root-settings" && (
          <div className="w-full py-2">

            {isFetchingConfig ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-3">
                <svg className="animate-spin h-6 w-6 text-[#e31e24]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span className="text-xs font-mono text-slate-500">Querying Root Configurations...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                <form onSubmit={handleSaveRootSettings} className="space-y-4">
                
                {/* 1. Admin Login Credentials Section */}
                <div className={`p-5 rounded-xl border ${isDark ? "bg-slate-900/20 border-slate-900" : "bg-white border-slate-150 shadow-xs"} space-y-3`}>
                  <h3 className={`text-xs font-mono uppercase tracking-wider font-extrabold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                    <KeyRound className="w-4 h-4 text-[#e31e24]" />
                    <span>Master Admin Sign-in Details</span>
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className={`text-[10px] font-mono tracking-wider font-extrabold block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                        Login Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={rootEmail}
                        onChange={(e) => setRootEmail(e.target.value)}
                        placeholder="admin@asialink.com"
                        className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark 
                            ? "bg-slate-950 border-slate-800 text-white placeholder-slate-750 focus:border-[#e31e24]" 
                            : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className={`text-[10px] font-mono tracking-wider font-extrabold block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                        Login Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showRootPassword ? "text" : "password"}
                          required
                          value={rootPassword}
                          onChange={(e) => setRootPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className={`w-full p-2.5 pr-10 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                            isDark 
                              ? "bg-slate-950 border-slate-800 text-white placeholder-slate-750 focus:border-[#e31e24]" 
                              : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowRootPassword(!showRootPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                        >
                          {showRootPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Security Questions management */}
                  <div className={`mt-4 pt-3.5 border-t ${isDark ? "border-slate-800/60" : "border-slate-150"} space-y-3`}>
                    <h4 className={`text-[11px] font-mono uppercase tracking-wider font-extrabold flex items-center gap-1.5 ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      <span>Security Questions & Answers (For Password Recovery)</span>
                    </h4>
                    
                    <p className={`text-[10px] leading-normal ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                      Configure three security questions and answers. These will be required to verify your identity if you ever forget your password. Answers are stored securely and verified case-insensitively.
                    </p>

                    <div className="grid grid-cols-1 gap-2.5">
                      {securityQuestions.map((q, index) => (
                        <div key={index} className={`p-3 rounded-xl border ${isDark ? "bg-slate-950/40 border-slate-900" : "bg-slate-50 border-slate-150"} grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-3`}>
                          <div className="space-y-1">
                            <label className={`text-[9px] font-mono tracking-wider font-extrabold uppercase ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                              Question #{index + 1}
                            </label>
                            <input
                              type="text"
                              required
                              value={q.question}
                              onChange={(e) => {
                                const newQs = [...securityQuestions];
                                newQs[index].question = e.target.value;
                                setSecurityQuestions(newQs);
                              }}
                              placeholder={`Security Question ${index + 1}`}
                              className={`w-full p-2 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                                isDark 
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-[#e31e24]" 
                                  : "bg-white border-slate-205 text-slate-900 focus:border-[#e31e24]"
                              }`}
                            />
                          </div>
                          
                          <div className="space-y-1">
                            <label className={`text-[9px] font-mono tracking-wider font-extrabold uppercase ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                              Confidential Answer *
                            </label>
                            <input
                              type="text"
                              required
                              value={q.answer}
                              onChange={(e) => {
                                const newQs = [...securityQuestions];
                                newQs[index].answer = e.target.value;
                                setSecurityQuestions(newQs);
                              }}
                              placeholder="Type answer here..."
                              className={`w-full p-2 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                                isDark 
                                  ? "bg-slate-950 border-slate-800 text-white focus:border-[#e31e24]" 
                                  : "bg-white border-slate-205 text-slate-900 focus:border-[#e31e24]"
                              }`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2. SMTP Server Configuration Section */}
                <div className={`p-5 rounded-xl border ${isDark ? "bg-slate-900/20 border-slate-900" : "bg-white border-slate-150 shadow-xs"} space-y-3`}>
                  <h3 className={`text-xs font-mono uppercase tracking-wider font-extrabold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                    <Mail className="w-4 h-4 text-[#e31e24]" />
                    <span>SMTP Mail Server Connection (Gmail or Custom)</span>
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                        SMTP Host (Server Address)
                      </label>
                      <input
                        type="text"
                        value={smtpHost}
                        onChange={(e) => setSmtpHost(e.target.value)}
                        placeholder="e.g. smtp.gmail.com"
                        className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark 
                            ? "bg-slate-950 border-slate-800 text-white placeholder-slate-750 focus:border-[#e31e24]" 
                            : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                        SMTP Port
                      </label>
                      <input
                        type="text"
                        value={smtpPort}
                        onChange={(e) => setSmtpPort(e.target.value)}
                        placeholder="e.g. 465, 587, 25"
                        className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark 
                            ? "bg-slate-950 border-slate-800 text-white placeholder-slate-750 focus:border-[#e31e24]" 
                            : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                        Connection Security
                      </label>
                      <select
                        value={smtpSecure ? "true" : "false"}
                        onChange={(e) => setSmtpSecure(e.target.value === "true")}
                        className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark 
                            ? "bg-slate-950 border-slate-800 text-white focus:border-[#e31e24]" 
                            : "bg-slate-50 border-slate-205 text-slate-900 focus:border-[#e31e24]"
                        }`}
                      >
                        <option value="true">SSL / TLS (Port 465 / Secure)</option>
                        <option value="false">STARTTLS / Non-SSL (Port 587 or 25)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    <div className="space-y-1.5">
                      <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                        SMTP Sender Username (Email)
                      </label>
                      <input
                        type="text"
                        value={smtpUser}
                        onChange={(e) => setSmtpUser(e.target.value)}
                        placeholder="sender@gmail.com"
                        className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                          isDark 
                            ? "bg-slate-950 border-slate-800 text-white placeholder-slate-750 focus:border-[#e31e24]" 
                            : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                        SMTP Password / App Password
                      </label>
                      <div className="relative">
                        <input
                          type={showSmtpPass ? "text" : "password"}
                          value={smtpPass}
                          onChange={(e) => setSmtpPass(e.target.value)}
                          placeholder="••••••••"
                          className={`w-full p-2.5 pr-10 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                            isDark 
                              ? "bg-slate-950 border-slate-800 text-white placeholder-slate-750 focus:border-[#e31e24]" 
                              : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowSmtpPass(!showSmtpPass)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                        >
                          {showSmtpPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Automated Auto-Run Status Indicator */}
                  <div className={`mt-4 p-3.5 rounded-lg border flex items-start gap-3 transition-colors ${
                    isDark 
                      ? "bg-[#e31e24]/5 border-[#e31e24]/15 text-[#e31e24]/90" 
                      : "bg-red-50/40 border-[#e31e24]/10 text-slate-850"
                  }`}>
                    <div className="p-2 rounded-md bg-[#e31e24]/10 text-[#e31e24] shrink-0 mt-0.5">
                      <Clock className="w-4 h-4 text-[#e31e24]" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono tracking-wider uppercase font-black text-[#e31e24]">
                          Auto-Run Celebration Engine
                        </span>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-extrabold uppercase bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                          Active & Monitoring
                        </span>
                      </div>
                      <p className="text-[10px] leading-normal text-slate-500 dark:text-slate-400">
                        The autonomous backend scheduler scans the staff database and company details every 12 hours. It automatically triggers anniversary congratulations and birthday greetings exactly on the scheduled date without requiring manual administrative action.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Form Action Controls */}
                <div className="flex justify-end gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={isSavingConfig}
                    className={`px-6 py-3 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer shadow-md transition-all duration-300 ${
                      isSavingConfig ? "opacity-60 cursor-not-allowed" : ""
                    } ${
                      buttonSuccess["root-settings"] 
                        ? "bg-emerald-600 hover:bg-emerald-700" 
                        : "bg-[#e31e24] hover:bg-red-600"
                    }`}
                  >
                    {buttonSuccess["root-settings"] ? (
                      <motion.div 
                        initial={{ scale: 0.5, opacity: 0 }} 
                        animate={{ scale: 1, opacity: 1 }} 
                        className="flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>Success !</span>
                      </motion.div>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>{isSavingConfig ? "Applying settings..." : "Save Config Options"}</span>
                      </>
                    )}
                  </button>
                </div>

              </form>

              {/* System Disaster Recovery & Maintenance Section */}
              <div className={`p-5 rounded-xl border ${isDark ? "bg-slate-900/20 border-slate-900" : "bg-white border-slate-150 shadow-xs"} space-y-4`}>
              <div className="flex items-center justify-between border-b border-dashed pb-3.5 border-slate-200 dark:border-slate-800">
                <h3 className={`text-xs font-mono uppercase tracking-wider font-extrabold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                  <Activity className="w-4 h-4 text-[#e31e24] animate-pulse" />
                  <span>Disaster Recovery & Local Backups</span>
                </h3>
                <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  Local Storage Engine
                </span>
              </div>

              <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                Manage your system database collections, uploaded attachments, and configurations. You can pack everything into a compressed ZIP archive for secondary server deployment, or upload a backup ZIP to restore your system completely.
              </p>

              <div className="flex flex-col gap-4">
                {/* 1. Download Backup List Item */}
                <div className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300 ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-slate-50 border-slate-200/60"}`}>
                  <div className="space-y-1 flex-1">
                    <h4 className={`text-[11px] font-bold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                      <Download className="w-3.5 h-3.5 text-blue-500" />
                      <span>Download System Backup</span>
                    </h4>
                    <p className="text-[10px] text-slate-500 leading-normal max-w-2xl">
                      Saves all JSON data collections, applicant CVs, and configurations in a single compressed ZIP package. This backup can be archived or used to restore the system later.
                    </p>
                  </div>
                  <div className="shrink-0 md:w-56">
                    <button
                      type="button"
                      onClick={handleDownloadBackup}
                      disabled={isDownloadingBackup}
                      className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white text-[11px] font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      {isDownloadingBackup ? (
                        <>
                          <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          <span>Bundling Backup...</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          <span>Export Backup Archive</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 2. Upload / Restore Backup List Item */}
                <div className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300 ${
                  restoreStatus === "success" 
                    ? "bg-emerald-500/5 border-emerald-500/20" 
                    : restoreStatus === "error"
                      ? "bg-rose-500/5 border-rose-500/20"
                      : isDark 
                        ? "bg-slate-950/40 border-slate-800" 
                        : "bg-slate-50 border-slate-200/60"
                }`}>
                  <div className="space-y-1 flex-1">
                    <h4 className={`text-[11px] font-bold flex items-center gap-2 ${
                      restoreStatus === "success" 
                        ? "text-emerald-500" 
                        : restoreStatus === "error"
                          ? "text-rose-500"
                          : isDark 
                            ? "text-slate-200" 
                            : "text-slate-800"
                    }`}>
                      {restoreStatus === "idle" && <Upload className="w-3.5 h-3.5 text-emerald-500" />}
                      {restoreStatus === "restoring" && (
                        <motion.div
                          animate={{ y: [0, -2, 0] }}
                          transition={{ repeat: Infinity, duration: 1 }}
                        >
                          <Upload className="w-3.5 h-3.5 text-amber-500" />
                        </motion.div>
                      )}
                      {restoreStatus === "success" && <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />}
                      {restoreStatus === "error" && <AlertCircle className="w-3.5 h-3.5 text-rose-500" />}
                      <span>
                        {restoreStatus === "idle" && "Restore System State"}
                        {restoreStatus === "restoring" && "Restoring Parameters..."}
                        {restoreStatus === "success" && "System State Restored!"}
                        {restoreStatus === "error" && "System Restore Failed"}
                      </span>
                    </h4>
                    <p className="text-[10px] text-slate-500 leading-normal max-w-2xl">
                      {restoreStatus === "idle" && "Upload an existing backup .zip file to replace all database collections and configuration data with the archived records."}
                      {restoreStatus === "restoring" && "Importing backup archives, overwriting server variables and database collections..."}
                      {restoreStatus === "success" && "The backup state has been successfully loaded on disk. Reloading interface..."}
                      {restoreStatus === "error" && (restoreErrorMsg || "The upload could not be processed. Please ensure a valid backup zip was selected.")}
                    </p>
                  </div>
                  <div className="shrink-0 md:w-56 relative">
                    {restoreStatus === "restoring" && (
                      <div className="w-full space-y-2 py-1">
                        <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: "0%" }}
                            animate={{ width: "95%" }}
                            transition={{ duration: 8, ease: "easeOut" }}
                            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500"
                          />
                        </div>
                        <div className="flex justify-between text-[8px] font-mono text-slate-400">
                          <span>Unzipping Files</span>
                          <span className="animate-pulse">Loading...</span>
                        </div>
                      </div>
                    )}

                    {restoreStatus === "success" && (
                      <div className="flex items-center gap-2 py-1 justify-center text-[10px] font-mono text-emerald-500">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                        </span>
                        <span>Reloading workspace...</span>
                      </div>
                    )}

                    {restoreStatus !== "restoring" && restoreStatus !== "success" && (
                      <>
                        <input
                          type="file"
                          accept=".zip"
                          disabled={false}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleRestoreBackup(file);
                          }}
                          className="hidden"
                          id="system-restore-input"
                        />
                        <label
                          htmlFor="system-restore-input"
                          className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {restoreStatus === "idle" && "Import Backup ZIP"}
                            {restoreStatus === "error" && "Try Uploading Again"}
                          </span>
                        </label>
                      </>
                    )}
                  </div>
                </div>

                {/* 3. Maintenance Mode List Item */}
                <div className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300 ${
                  maintenanceMode 
                    ? "bg-red-500/5 border-red-500/20" 
                    : "bg-emerald-500/5 border-emerald-500/20"
                }`}>
                  <div className="space-y-1 flex-1">
                    <h4 className={`text-[11px] font-bold flex items-center gap-2 ${
                      maintenanceMode ? "text-red-500" : "text-emerald-500"
                    }`}>
                      <Activity className={`w-3.5 h-3.5 ${maintenanceMode ? "text-red-500 animate-pulse" : "text-emerald-500"}`} />
                      <span>Maintenance Mode</span>
                    </h4>
                    <p className="text-[10px] text-slate-500 leading-normal max-w-2xl">
                      Temporarily block public visitors from accessing the portal while performing critical updates, restores, or database structural changes.
                    </p>
                  </div>
                  <div className="shrink-0 md:w-56">
                    <div className={`flex items-center justify-between gap-3 p-2 rounded-xl border transition-all duration-300 w-full ${
                      maintenanceMode 
                        ? "bg-red-50/70 border-red-200 dark:bg-red-950/10 dark:border-red-900/40" 
                        : "bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/10 dark:border-emerald-900/40"
                    }`}>
                      <div className="flex flex-col text-left">
                        <span className={`text-[10px] font-extrabold tracking-wider uppercase transition-colors duration-300 ${
                          maintenanceMode ? "text-red-800 dark:text-red-300" : "text-emerald-800 dark:text-emerald-300"
                        }`}>
                          System Access
                        </span>
                        <span className={`text-[8px] font-mono leading-none mt-0.5 transition-all duration-300 ${
                          maintenanceMode 
                            ? "text-[#e31e24] dark:text-red-400 font-extrabold animate-pulse" 
                            : "text-emerald-600 dark:text-emerald-400 font-bold"
                        }`}>
                          {maintenanceMode ? "BLOCKED (ACTIVE)" : "ALLOWED (DEACTIVE)"}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={isTogglingMaintenance}
                        onClick={() => handleToggleMaintenance(!maintenanceMode)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          maintenanceMode ? "bg-[#e31e24]" : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                            maintenanceMode ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>

                {/* 4. Fully Factory Reset List Item */}
                <div className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300 ${
                  resetStatus === "success"
                    ? "bg-emerald-500/5 border-emerald-500/20"
                    : resetStatus === "error"
                      ? "bg-rose-500/5 border-rose-500/20"
                      : resetStatus === "resetting"
                        ? "bg-red-500/5 border-red-500/20"
                        : isDark 
                          ? "bg-slate-950/40 border-slate-800" 
                          : "bg-slate-50 border-slate-200/60"
                }`}>
                  <div className="space-y-1 flex-1">
                    <h4 className={`text-[11px] font-bold flex items-center gap-1.5 ${
                      resetStatus === "success"
                        ? "text-emerald-500"
                        : resetStatus === "error"
                          ? "text-rose-500"
                          : "text-red-500"
                    }`}>
                      {resetStatus === "idle" && <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                      {resetStatus === "resetting" && (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                        >
                          <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                        </motion.div>
                      )}
                      {resetStatus === "success" && <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />}
                      {resetStatus === "error" && <AlertCircle className="w-3.5 h-3.5 text-rose-500" />}
                      <span>
                        {resetStatus === "idle" && "Emergency System Wipe"}
                        {resetStatus === "resetting" && "Factory Reset in Progress..."}
                        {resetStatus === "success" && "System Fully Factory Reset!"}
                        {resetStatus === "error" && "Factory Reset Failed"}
                      </span>
                    </h4>
                    <p className="text-[10px] text-slate-500 leading-normal max-w-2xl">
                      {resetStatus === "idle" && "Wipes all vacancies, contact messages, applicant media, custom page configurations, and resets administrator configurations back to fresh system defaults. This will also securely wipe all synced database collections and uploaded files from Firebase Firestore (if connected)."}
                      {resetStatus === "resetting" && "Decommissioning database files, dropping local JSON stores, clearing active directory uploads, wiping Firebase Firestore collections, and resetting root admin settings..."}
                      {resetStatus === "success" && "Wipe completed. Session closed. Page will automatically redirect you to login."}
                      {resetStatus === "error" && (resetErrorMsg || "The factory reset could not be safely initiated. Please verify admin privileges.")}
                    </p>
                  </div>
                  <div className="shrink-0 md:w-56">
                    {resetStatus === "resetting" && (
                      <div className="w-full space-y-2 py-1">
                        <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: "0%" }}
                            animate={{ width: "95%" }}
                            transition={{ duration: 5, ease: "easeOut" }}
                            className="h-full bg-gradient-to-r from-red-600 to-amber-500"
                          />
                        </div>
                        <div className="flex justify-between text-[8px] font-mono text-slate-400">
                          <span>Wiping System Files & Cache</span>
                          <span className="animate-pulse">Cleaning...</span>
                        </div>
                      </div>
                    )}

                    {resetStatus === "success" && (
                      <div className="flex items-center gap-2 py-1 justify-center text-[10px] font-mono text-emerald-500">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                        </span>
                        <span>Redirecting to login...</span>
                      </div>
                    )}

                    {resetStatus !== "resetting" && resetStatus !== "success" && (
                      <div className="w-full">
                        {showResetConfirm ? (
                          <div className="space-y-2 w-full">
                            <p className="text-[9px] font-mono text-red-500">
                              Type <strong className="font-extrabold select-all">RESET</strong> below to authorize:
                            </p>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={resetInputPhrase}
                                onChange={(e) => setResetInputPhrase(e.target.value)}
                                placeholder="Type RESET"
                                className={`p-1.5 rounded border text-[10px] font-mono outline-none w-full ${
                                  isDark 
                                    ? "bg-slate-950 border-slate-800 text-white animate-pulse" 
                                    : "bg-slate-50 border-slate-250 text-slate-900"
                                }`}
                              />
                              <button
                                type="button"
                                onClick={handleFactoryReset}
                                disabled={isResetting}
                                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold rounded-lg shrink-0 cursor-pointer transition-all active:scale-95"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setShowResetConfirm(false);
                                  setResetInputPhrase("");
                                }}
                                className="px-2 py-1.5 bg-slate-500 hover:bg-slate-600 text-white text-[10px] font-bold rounded-lg shrink-0 cursor-pointer transition-all active:scale-95"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowResetConfirm(true)}
                            className="w-full py-2 border border-red-500/30 text-red-500 hover:bg-red-500/10 text-[11px] font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Purge & Reset All Data</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    )}

        {/* ======================================= */}
        {/* TAB 7: COMPANY DETAILS CONFIGURATION */}
        {/* ======================================= */}
        {activeTab === "company-details" && (
          <div className="space-y-6 w-full py-2">

            <form onSubmit={handleSaveCompanyDetails} className="space-y-6">

              {/* BRAND ASSETS SECTION (TOP): Company Logo & Hero Background Side-by-Side */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* BRAND ASSETS: Corporate Identity Logo Changer */}
                <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/20 border-slate-900" : "bg-white border-slate-150 shadow-xs"} space-y-5 flex flex-col justify-between`}>
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className={`text-xs font-mono uppercase tracking-wider font-extrabold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#e31e24]" />
                        <span>Corporate Logo Assets</span>
                      </h3>
                      <span className="px-2.5 py-1 text-[10px] font-bold rounded-full bg-[#e31e24]/10 text-[#e31e24] border border-[#e31e24]/10 flex items-center gap-1">
                        <span className="w-1 h-1 rounded-full bg-[#e31e24]" />
                        Required: PNG Format
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">Upload transparent PNG logo file used in the website header, footer, and brand identifiers.</p>
                  </div>

                  <div 
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsLogoDragActive(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsLogoDragActive(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsLogoDragActive(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) {
                        handleLogoUpload(file);
                      }
                    }}
                    className={`relative overflow-hidden rounded-xl border-2 border-dashed transition-all duration-300 min-h-[220px] flex flex-col justify-center items-center ${
                      isLogoDragActive
                        ? "border-[#e31e24] bg-[#e31e24]/5 scale-[0.99] shadow-inner"
                        : companyLogoUrl 
                          ? "border-slate-300/40 hover:border-slate-400/60 bg-slate-950/20" 
                          : isDark
                            ? "border-slate-800 hover:border-[#e31e24]/40 bg-slate-950/40"
                            : "border-slate-200 hover:border-[#e31e24]/40 bg-slate-50/50"
                    }`}
                  >
                    {companyLogoUrl ? (
                      <div className="relative group w-full h-full flex flex-col justify-between p-5 min-h-[220px]">
                        {/* Checkerboard Pattern for transparent background representation */}
                        <div className="absolute inset-0 bg-[linear-gradient(45deg,#ccc_25%,transparent_25%),linear-gradient(-45deg,#ccc_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#ccc_75%),linear-gradient(-45deg,transparent_75%,#ccc_75%)] bg-[size:16px_16px] bg-[position:0_0,0_8px,8px_-8px,8px_0] opacity-[0.04] dark:opacity-[0.02]" />
                        
                        <div className="relative z-10 flex justify-between items-start">
                          <span className="bg-slate-950/75 backdrop-blur-md px-2.5 py-1 rounded-md text-[10px] font-mono text-slate-300 border border-slate-800">
                            Active Logo
                          </span>
                          <div className="flex gap-2">
                            <label className="px-2.5 py-1 bg-[#e31e24] hover:bg-[#c21419] text-white rounded-md text-[10px] font-extrabold shadow-sm cursor-pointer flex items-center gap-1 transition-all active:scale-95">
                              <Upload className="w-3 h-3" />
                              <span>Replace</span>
                              <input
                                type="file"
                                accept="image/png"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleLogoUpload(file);
                                  }
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={async () => {
                                const oldLogo = companyLogoUrl;
                                setCompanyLogoUrl("");
                                // Sync back to CMS too!
                                await onSaveCMS({
                                  ...cmsData,
                                  logoUrl: ""
                                });
                                notifySuccess("Custom logo removed. Falling back to default logo.");
                                // Call server to delete previous logo
                                if (oldLogo && (oldLogo.startsWith("/uploads/") || oldLogo.startsWith("/src/images/") || oldLogo.startsWith("/company_logo_"))) {
                                  try {
                                    const token = sessionStorage.getItem("asialink_admin_token") || "";
                                    await fetch("/api/upload-logo", {
                                      method: "POST",
                                      headers: { 
                                        "Content-Type": "application/json",
                                        "Authorization": `Bearer ${token}`
                                      },
                                      body: JSON.stringify({ 
                                        base64: "data:image/png;base64,", 
                                        filename: "remove.png",
                                        previousPath: oldLogo 
                                      })
                                    });
                                  } catch (e) {
                                    console.log("Cleanup error:", e);
                                  }
                                }
                              }}
                              className="p-1 bg-black/65 hover:bg-red-600/90 text-slate-300 hover:text-white rounded-md border border-slate-850 transition-all cursor-pointer"
                              title="Delete Logo File"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Centered Image Container with elegant borders and glow */}
                        <div className="relative z-10 flex-1 flex items-center justify-center p-3">
                          <img 
                            src={companyLogoUrl} 
                            alt="Company Logo Live Preview" 
                            className="max-h-24 w-auto object-contain filter drop-shadow-md select-none transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>

                        <div className="relative z-10 flex items-center justify-between text-[9px] font-mono text-slate-400 bg-slate-950/45 -mx-5 -mb-5 px-3 py-1.5 border-t border-white/5">
                          <span className="truncate max-w-[200px]">{companyLogoUrl}</span>
                          <span className="shrink-0 bg-slate-800 text-slate-300 px-1 py-0.5 rounded uppercase font-bold">PNG Only</span>
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center p-6 text-center cursor-pointer group w-full h-full min-h-[220px]">
                        <input
                          type="file"
                          accept="image/png"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleLogoUpload(file);
                            }
                          }}
                        />
                        
                        <div className={`p-3.5 rounded-full border-2 border-dashed mb-3 transition-all duration-300 ${
                          isLogoDragActive 
                            ? "bg-[#e31e24]/10 border-[#e31e24] scale-110" 
                            : "bg-slate-500/5 border-slate-300/50 group-hover:border-[#e31e24]/55 group-hover:bg-[#e31e24]/5 group-hover:rotate-12"
                        }`}>
                          <Upload className={`w-5.5 h-5.5 transition-colors duration-300 ${
                            isLogoDragActive 
                              ? "text-[#e31e24]" 
                              : "text-slate-400 group-hover:text-[#e31e24]"
                          }`} />
                        </div>

                        <span className={`text-[11px] font-extrabold mb-1 tracking-tight ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                          {isLogoDragActive ? "Drop PNG logo file here!" : "Drag & drop company PNG logo"}
                        </span>
                        <span className="text-[9px] text-slate-400 max-w-xs mb-3.5">
                          Must be high-resolution <b>PNG</b> file with transparent background.
                        </span>

                        <span className={`px-3 py-1.5 border rounded-lg text-[10px] font-bold shadow-xs transition-all ${
                          isDark 
                            ? "border-slate-800 bg-slate-900 text-slate-300 group-hover:bg-slate-800/80 group-hover:text-white" 
                            : "border-slate-200 bg-white text-slate-700 group-hover:border-slate-300 group-hover:shadow-sm"
                        }`}>
                          Choose PNG File
                        </span>
                      </label>
                    )}
                  </div>
                </div>

                {/* BRAND ASSETS: Hero Section Banner Background Changer */}
                <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/20 border-slate-900" : "bg-white border-slate-150 shadow-xs"} space-y-5 flex flex-col justify-between`}>
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className={`text-xs font-mono uppercase tracking-wider font-extrabold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#e31e24]" />
                        <span>Hero Banner Background</span>
                      </h3>
                      {heroBgUrl && (
                        <span className="px-2.5 py-1 text-[10px] font-bold rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/10 flex items-center gap-1">
                          <span className="w-1 h-1 rounded-full bg-emerald-500" />
                          Live Banner Active
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">Upload landscape image to display behind the main hero tagline & company branding.</p>
                  </div>

                  <div 
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsHeroDragActive(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsHeroDragActive(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsHeroDragActive(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) {
                        handleHeroBgUpload(file);
                      }
                    }}
                    className={`relative overflow-hidden rounded-xl border-2 border-dashed transition-all duration-300 min-h-[220px] flex flex-col justify-center items-center ${
                      isHeroDragActive
                        ? "border-[#e31e24] bg-[#e31e24]/5 scale-[0.99] shadow-inner"
                        : heroBgUrl 
                          ? "border-slate-300/40 hover:border-slate-400/60" 
                          : isDark
                            ? "border-slate-800 hover:border-[#e31e24]/40 bg-slate-950/40"
                            : "border-slate-200 hover:border-[#e31e24]/40 bg-slate-50/50"
                    }`}
                  >
                    {heroBgUrl ? (
                      <div className="relative group w-full h-full min-h-[220px] flex flex-col justify-between p-5">
                        <img 
                          src={heroBgUrl} 
                          alt="Hero Banner Live Preview" 
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/60 transition-opacity duration-300 group-hover:bg-black/55" />

                        <div className="relative z-10 flex justify-between items-start">
                          <div className="bg-slate-950/70 backdrop-blur-md px-2 py-1 rounded border border-slate-800 text-[9px] font-mono text-slate-300">
                            Sandbox Preview
                          </div>
                          <div className="flex gap-2">
                            <label className="px-2.5 py-1 bg-[#e31e24] hover:bg-[#c21419] text-white rounded-md text-[10px] font-extrabold shadow-md cursor-pointer flex items-center gap-1 transition-all active:scale-95">
                              <Upload className="w-3 h-3" />
                              <span>Replace</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleHeroBgUpload(file);
                                  }
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={async () => {
                                setHeroBgUrl("");
                                await onSaveCMS({
                                  ...cmsData,
                                  heroBgUrl: ""
                                });
                                notifySuccess("Custom banner removed. Falling back to default landscape.");
                              }}
                              className="p-1 bg-black/65 hover:bg-red-600/90 text-slate-300 hover:text-white rounded-md border border-slate-850 transition-all cursor-pointer"
                              title="Remove Banner"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="relative z-10 max-w-xs mt-3 space-y-0.5 text-left pointer-events-none select-none">
                          <h4 className="text-white font-bold text-xs leading-tight drop-shadow-md">
                            Asia Link Services
                          </h4>
                          <p className="text-slate-200 text-[8px] line-clamp-2 drop-shadow-sm font-medium leading-tight">
                            Nepal's Premier Licensed Recruitment Agency
                          </p>
                        </div>

                        <div className="relative z-10 flex items-center justify-between text-[9px] font-mono text-slate-300 bg-black/55 backdrop-blur-sm -mx-5 -mb-5 px-3 py-1.5 border-t border-white/5">
                          <span className="truncate max-w-[200px]">{heroBgUrl}</span>
                          <span className="shrink-0 bg-white/10 px-1 py-0.5 rounded font-bold uppercase text-[8px]">JPG/WEBP</span>
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center p-6 text-center cursor-pointer group w-full h-full min-h-[220px]">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleHeroBgUpload(file);
                            }
                          }}
                        />
                        
                        <div className={`p-3.5 rounded-full border-2 border-dashed mb-3 transition-all duration-300 ${
                          isHeroDragActive 
                            ? "bg-[#e31e24]/10 border-[#e31e24] scale-110" 
                            : "bg-slate-500/5 border-slate-300/50 group-hover:border-[#e31e24]/55 group-hover:bg-[#e31e24]/5 group-hover:rotate-12"
                        }`}>
                          <Upload className={`w-5.5 h-5.5 transition-colors duration-300 ${
                            isHeroDragActive 
                              ? "text-[#e31e24]" 
                              : "text-slate-400 group-hover:text-[#e31e24]"
                          }`} />
                        </div>

                        <span className={`text-[11px] font-extrabold mb-1 tracking-tight ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                          {isHeroDragActive ? "Drop your banner file here!" : "Drag & drop custom banner background"}
                        </span>
                        <span className="text-[9px] text-slate-400 max-w-xs mb-3.5">
                          Supports high-res PNG, JPG, or WEBP landscape banners (Max 1MB).
                        </span>

                        <span className={`px-3 py-1.5 border rounded-lg text-[10px] font-bold shadow-xs transition-all ${
                          isDark 
                            ? "border-slate-800 bg-slate-900 text-slate-300 group-hover:bg-slate-800/80 group-hover:text-white" 
                            : "border-slate-200 bg-white text-slate-700 group-hover:border-slate-300 group-hover:shadow-sm"
                        }`}>
                          Choose Landscape File
                        </span>
                      </label>
                    )}
                  </div>
                </div>

              </div>

              {/* SECTION A: Primary Contact Details */}
              <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/20 border-slate-900" : "bg-white border-slate-150 shadow-xs"} space-y-4`}>
                <h3 className={`text-xs font-mono uppercase tracking-wider font-extrabold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#e31e24]" />
                  <span>Primary Contacts & Address</span>
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider font-extrabold block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Telephone/Phone Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={companyPhone}
                      onChange={(e) => { setCompanyPhone(e.target.value); setIsCompanyDetailsDirty(true); }}
                      placeholder="+977-1-4015639"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white placeholder-slate-400 focus:border-[#e31e24]" 
                          : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                      }`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Alternate Phone Number
                    </label>
                    <input
                      type="text"
                      value={companyAltPhone}
                      onChange={(e) => { setCompanyAltPhone(e.target.value); setIsCompanyDetailsDirty(true); }}
                      placeholder="+977-1-4015701"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white placeholder-slate-400 focus:border-[#e31e24]" 
                          : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                      }`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider font-extrabold block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Primary Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={companyEmail}
                      onChange={(e) => { setCompanyEmail(e.target.value); setIsCompanyDetailsDirty(true); }}
                      placeholder="info@asialinkservices.com"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white placeholder-slate-400 focus:border-[#e31e24]" 
                          : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                      }`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Alternate Email Address
                    </label>
                    <input
                      type="email"
                      value={companyAltEmail}
                      onChange={(e) => { setCompanyAltEmail(e.target.value); setIsCompanyDetailsDirty(true); }}
                      placeholder="jobasialink119@gmail.com"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white placeholder-slate-400 focus:border-[#e31e24]" 
                          : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                      }`}
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className={`text-[10px] font-mono tracking-wider font-extrabold block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Physical Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={companyAddress}
                      onChange={(e) => { setCompanyAddress(e.target.value); setIsCompanyDetailsDirty(true); }}
                      placeholder="Bansbari, Ring Road (Opposite to Bhatbhateni Super Market), Kathmandu, Nepal"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white placeholder-slate-400 focus:border-[#e31e24]" 
                          : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                      }`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      P.O. Box Number
                    </label>
                    <input
                      type="text"
                      value={companyPostalBox}
                      onChange={(e) => { setCompanyPostalBox(e.target.value); setIsCompanyDetailsDirty(true); }}
                      placeholder="P.O. Box: 21844"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white placeholder-slate-400 focus:border-[#e31e24]" 
                          : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                      }`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Official Website Address
                    </label>
                    <input
                      type="text"
                      value={companyWebsite}
                      onChange={(e) => { setCompanyWebsite(e.target.value); setIsCompanyDetailsDirty(true); }}
                      placeholder="https://asialinkservices.com"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white placeholder-slate-400 focus:border-[#e31e24]" 
                          : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                      }`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Company Established Date (Confidential)
                    </label>
                    <input
                      type="date"
                      value={companyEstablishedDate}
                      onChange={(e) => { setCompanyEstablishedDate(e.target.value); setIsCompanyDetailsDirty(true); }}
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white focus:border-[#e31e24]" 
                          : "bg-slate-50 border-slate-205 text-slate-900 focus:border-[#e31e24]"
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION B: Social Networks */}
              <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/20 border-slate-900" : "bg-white border-slate-150 shadow-xs"} space-y-4`}>
                <h3 className={`text-xs font-mono uppercase tracking-wider font-extrabold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                  <span>Social Media & Chat Links</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Facebook Page URL
                    </label>
                    <input
                      type="url"
                      value={companyFacebook}
                      onChange={(e) => { setCompanyFacebook(e.target.value); setIsCompanyDetailsDirty(true); }}
                      placeholder="https://www.facebook.com/asialinkservicespvtltd"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-blue-500 ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white placeholder-slate-400 focus:border-blue-500" 
                          : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-blue-500"
                      }`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      WhatsApp Share Link / Mobile Direct
                    </label>
                    <input
                      type="text"
                      value={companyWhatsapp}
                      onChange={(e) => { setCompanyWhatsapp(e.target.value); setIsCompanyDetailsDirty(true); }}
                      placeholder="https://wa.me/9779851330547"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-emerald-500 ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white placeholder-slate-400 focus:border-emerald-500" 
                          : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-emerald-500"
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION C: Google Maps Coordinates & Integration */}
              <div className={`p-6 rounded-2xl border ${isDark ? "bg-slate-900/20 border-slate-900" : "bg-white border-slate-150 shadow-xs"} space-y-4`}>
                <h3 className={`text-xs font-mono uppercase tracking-wider font-extrabold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#e31e24]" />
                  <span>Google Map Integrations</span>
                </h3>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Google Maps Share Link (Redirect URL)
                    </label>
                    <input
                      type="url"
                      value={companyGoogleMapLink}
                      onChange={(e) => { setCompanyGoogleMapLink(e.target.value); setIsCompanyDetailsDirty(true); }}
                      placeholder="https://maps.app.goo.gl/QDaaqr6mcDDeKW7W6"
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white placeholder-slate-400 focus:border-[#e31e24]" 
                          : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                      }`}
                    />
                    <p className="text-[10px] text-slate-400">Used for the floating action badges, "View Map" links, and CTAs across the pages.</p>
                  </div>

                  <div className="space-y-1.5">
                    <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Google Maps Iframe Embed SRC URL
                    </label>
                    <textarea
                      rows={3}
                      value={companyGoogleMapEmbed}
                      onChange={(e) => { setCompanyGoogleMapEmbed(e.target.value); setIsCompanyDetailsDirty(true); }}
                      placeholder="https://www.google.com/maps/embed?pb=!1m18!1m12!3m3!..."
                      className={`w-full p-2.5 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-[#e31e24] ${
                        isDark 
                          ? "bg-slate-950 border-slate-800 text-white placeholder-slate-400 focus:border-[#e31e24]" 
                          : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-[#e31e24]"
                      }`}
                    />
                    <p className="text-[10px] text-slate-400">Used for rendering the live interactive map element inside the Contact View section. Paste only the <b>src="..."</b> parameter inside the iframe tag generated from Google Maps Share option.</p>
                  </div>
                </div>
              </div>



              {/* Form Actions */}
              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="submit"
                  disabled={isSavingCompany}
                  className={`px-6 py-3 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer shadow-md transition-all duration-300 ${
                    isSavingCompany ? "opacity-60 cursor-not-allowed" : ""
                  } ${
                    buttonSuccess["company-details"] 
                      ? "bg-emerald-600 hover:bg-emerald-700" 
                      : "bg-[#e31e24] hover:bg-red-600"
                  }`}
                >
                  {buttonSuccess["company-details"] ? (
                    <motion.div 
                      initial={{ scale: 0.5, opacity: 0 }} 
                      animate={{ scale: 1, opacity: 1 }} 
                      className="flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>Success !</span>
                    </motion.div>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>{isSavingCompany ? "Saving Company Info..." : "Apply Corporate Details"}</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        )}



        {/* ======================================= */}
        {/* TAB: CONTACT FORM INQUIRIES (DATABASE-BACKED) */}
        {/* ======================================= */}
        {activeTab === "messages" && (() => {
          if (selectedInquiryDetail) {
            const msg = messages.find(m => m.id === selectedInquiryDetail.id) || selectedInquiryDetail;
            const firstInitial = msg.name ? msg.name.charAt(0).toUpperCase() : "G";
            const isMsgResolved = !!msg.replyText;

            return (
              <div className="space-y-6 w-full max-w-none py-2 animate-fadeIn">
                {/* Back button and breadcrumbs row */}
                <div className="flex items-center justify-between gap-4 border-b border-slate-500/10 pb-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedInquiryDetail(null);
                      setActiveReplyId(null);
                      setReplyContent("");
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                      isDark 
                        ? "border-slate-800 bg-slate-900/50 hover:bg-slate-800 text-slate-200" 
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm"
                    }`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Inquiry Inbox</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 text-[10px] font-sans font-bold tracking-wider rounded ${
                      isDark ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-500"
                    }`}>
                      ID: {msg.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm({ type: "message", id: msg.id, title: `Contact Inquiry from ${msg.name}` })}
                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer border border-transparent hover:border-red-500/10"
                      title="Delete Inquiry Log"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Main detail content grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left columns (Inquiry Message & Action Center) */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Message Body Card */}
                    <div className={`p-6 rounded-2xl border shadow-xs space-y-4 ${
                      isDark ? "bg-slate-900/30 border-slate-800" : "bg-white border-slate-150"
                    }`}>
                      <div className="border-b border-dashed border-slate-500/15 pb-3">
                        <span className="text-[10px] text-indigo-500 font-sans tracking-widest block uppercase font-bold">
                          Inquiry Subject / Topic
                        </span>
                        <h3 className={`text-base font-extrabold mt-1 font-sans ${isDark ? "text-white" : "text-slate-900"}`}>
                          {msg.subject || "General Inquiry / Feedback"}
                        </h3>
                      </div>

                      <div className="space-y-2">
                        <span className="text-[9px] text-slate-400 font-sans block uppercase tracking-widest font-bold">
                          Full Message Body Payload
                        </span>
                        <div className={`p-5 rounded-xl border text-sm leading-relaxed whitespace-pre-wrap select-text font-sans ${
                          isDark ? "bg-slate-950/80 border-slate-850 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-800"
                        }`}>
                          {msg.message}
                        </div>
                      </div>
                    </div>

                    {/* Action Center Card */}
                    <div className={`p-6 rounded-2xl border shadow-xs space-y-4 ${
                      isDark ? "bg-slate-900/30 border-slate-800" : "bg-white border-slate-150"
                    }`}>
                      <h4 className={`text-xs font-sans font-bold uppercase tracking-widest ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                        SMTP Response & Resolve Terminal
                      </h4>

                      {isMsgResolved ? (
                        <div className={`p-4 rounded-xl border ${
                          isDark ? "bg-emerald-950/10 border-emerald-900/20 text-emerald-300" : "bg-emerald-50 border-emerald-100 text-emerald-900"
                        } space-y-3`}>
                          <span className="text-[9px] font-sans font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 block">
                            Delivered Response Log
                          </span>
                          <div className="text-xs leading-relaxed whitespace-pre-wrap font-sans p-4 rounded-lg bg-white/5 dark:bg-slate-950/20 border border-emerald-500/10 select-text">
                            {msg.replyText}
                          </div>
                          <div className="text-[10px] text-slate-400 font-sans font-medium text-right">
                            Dispatched On: {msg.repliedAt ? new Date(msg.repliedAt).toLocaleString() : "Date Log Missing"}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <p className="text-xs text-slate-500 leading-relaxed">
                            Draft a direct reply below. When sent, this will dispatch a secure HTML SMTP support response email to <span className="font-bold text-indigo-500">{msg.email}</span> and mark this ticket as resolved.
                          </p>

                          <div className="space-y-2">
                            <label className="text-[10px] font-sans font-bold text-slate-400 dark:text-slate-500 block uppercase tracking-widest">
                              Draft Reply Text ({replyContent.length} characters)
                            </label>
                            <textarea
                              value={replyContent}
                              onChange={(e) => setReplyContent(e.target.value)}
                              placeholder="Write your response here..."
                              rows={8}
                              className={`w-full text-xs p-4 rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                                isDark 
                                  ? "bg-slate-950 border-slate-800 text-slate-100 focus:border-blue-500" 
                                  : "bg-white border-slate-250 text-slate-800 focus:border-blue-500 shadow-xs"
                              }`}
                            />
                          </div>

                          <div className="flex items-center justify-end gap-3 pt-2">
                            <button
                              type="button"
                              onClick={() => setReplyContent("")}
                              disabled={isSendingReply || !replyContent}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                isDark ? "bg-slate-800 hover:bg-slate-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                              } disabled:opacity-40`}
                            >
                              Reset Draft
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await handleSendReply(msg.id);
                              }}
                              disabled={isSendingReply || !replyContent.trim()}
                              className={`px-5 py-2 text-white text-xs font-bold rounded-xl flex items-center gap-2 disabled:opacity-50 transition-all duration-300 shadow-xs cursor-pointer ${
                                buttonSuccess["reply-" + msg.id] 
                                  ? "bg-emerald-600 hover:bg-emerald-700" 
                                  : "bg-[#e31e24] hover:bg-[#c1151a]"
                              }`}
                            >
                              {buttonSuccess["reply-" + msg.id] ? (
                                <motion.div 
                                  initial={{ scale: 0.5, opacity: 0 }} 
                                  animate={{ scale: 1, opacity: 1 }} 
                                  className="flex items-center gap-1.5"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Email Dispatched & Resolved!</span>
                                </motion.div>
                              ) : isSendingReply ? (
                                <>
                                  <span className="animate-spin h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full" />
                                  <span>Sending...</span>
                                </>
                              ) : (
                                <>
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Send Support Reply via SMTP</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right column (Sender Dossier & Metadata) */}
                  <div className="space-y-6">
                    {/* Sender profile card */}
                    <div className={`p-6 rounded-2xl border shadow-xs space-y-5 ${
                      isDark ? "bg-slate-900/30 border-slate-800" : "bg-white border-slate-150"
                    }`}>
                      <h4 className={`text-xs font-sans font-bold uppercase tracking-widest text-slate-400 border-b border-slate-500/10 pb-2`}>
                        Sender Dossier & Contact
                      </h4>

                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center font-black text-lg border ${
                          isDark 
                            ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" 
                            : "bg-indigo-50 text-indigo-600 border-indigo-100"
                        }`}>
                          {firstInitial}
                        </div>
                        <div className="min-w-0">
                          <h3 className={`text-sm font-extrabold truncate font-sans ${isDark ? "text-white" : "text-slate-900"}`}>
                            {msg.name}
                          </h3>
                          <span className="text-[10px] text-slate-400 font-sans font-medium">
                            Guest Inquirer
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3.5 text-xs font-sans">
                        <div className="space-y-1">
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 font-sans block uppercase tracking-widest font-bold">Email Coordinates</span>
                          <a 
                            href={`mailto:${msg.email}`} 
                            className="font-bold text-indigo-500 hover:underline flex items-center gap-1.5 break-all font-sans"
                          >
                            <Mail className="w-4 h-4 flex-shrink-0 text-slate-400" />
                            <span>{msg.email}</span>
                          </a>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 font-sans block uppercase tracking-widest font-bold">Telephone Number</span>
                          {msg.phone ? (
                            <a 
                              href={`tel:${msg.phone}`} 
                              className={`font-semibold hover:underline flex items-center gap-1.5 font-sans ${isDark ? "text-slate-200" : "text-slate-800"}`}
                            >
                              <span className="text-base">📞</span>
                              <span>{msg.phone}</span>
                            </a>
                          ) : (
                            <span className="text-slate-400 italic font-sans">Not specified</span>
                          )}
                        </div>

                        <div className="space-y-1">
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 font-sans block uppercase tracking-widest font-bold">Date/Time Submitted</span>
                          <p className={`font-semibold flex items-center gap-1.5 font-sans ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                            <Calendar className="w-4 h-4 text-slate-400" />
                            <span>{new Date(msg.submittedAt).toLocaleString()}</span>
                          </p>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 font-sans block uppercase tracking-widest font-bold">Resolution Status</span>
                          <div className="pt-0.5 font-sans">
                            {isMsgResolved ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-sans font-bold uppercase tracking-wider rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/15">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                <span>Resolved Ticket</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-sans font-bold uppercase tracking-wider rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/15 animate-pulse">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                <span>Awaiting Reply</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          const activeMessages = messages.filter(m => !m.replyText);
          const resolvedMessages = messages.filter(m => m.replyText);

          const totalCount = messages.length;
          const activeCount = activeMessages.length;
          const resolvedCount = resolvedMessages.length;
          const responseRate = totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;

          const currentList = messageSubTab === "active" ? activeMessages : resolvedMessages;
          const itemsPerPage = 10;
          const totalPages = Math.max(1, Math.ceil(currentList.length / itemsPerPage));
          
          // Enforce bounds
          const currentPage = Math.min(messagePage, totalPages);
          const startIndex = (currentPage - 1) * itemsPerPage;
          const endIndex = startIndex + itemsPerPage;
          const paginatedMessages = currentList.slice(startIndex, endIndex);

          return (
            <div className="space-y-6 w-full max-w-none py-2">
              {/* SECTION CONTROLS: FILTER TABS */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-500/10 pb-1">
                <div className="flex items-center gap-2 p-1 bg-slate-500/5 rounded-xl border border-slate-500/5 max-w-xs sm:max-w-md">
                  <button
                    type="button"
                    onClick={() => { setMessageSubTab("active"); setMessagePage(1); }}
                    className={`flex-1 py-2 px-4 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      messageSubTab === "active"
                        ? "bg-[#e31e24] text-white shadow-md animate-pulse"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Active Tickets</span>
                    <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded-md ${
                      messageSubTab === "active" ? "bg-white/20 text-white" : "bg-slate-500/10 text-slate-500"
                    }`}>
                      {activeCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMessageSubTab("resolved"); setMessagePage(1); }}
                    className={`flex-1 py-2 px-4 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      messageSubTab === "resolved"
                        ? "bg-emerald-600 text-white shadow-md"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Resolved Tickets</span>
                    <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded-md ${
                      messageSubTab === "resolved" ? "bg-white/20 text-white" : "bg-slate-500/10 text-slate-500"
                    }`}>
                      {resolvedCount}
                    </span>
                  </button>
                </div>

                <div className="text-[10px] font-mono text-slate-400">
                  Total indexed database inquiries: {totalCount}
                </div>
              </div>

              {isLoadingMessages ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-3">
                  <svg className="animate-spin h-6 w-6 text-[#e31e24]" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span className="text-xs font-mono text-slate-500">Querying Inbox Logs...</span>
                </div>
              ) : currentList.length === 0 ? (
                <div className={`p-16 text-center rounded-2xl border ${
                  isDark ? "border-slate-900 bg-slate-950/20" : "border-slate-150 bg-slate-50/50"
                } space-y-3 max-w-xl mx-auto`}>
                  <div className="w-12 h-12 bg-slate-500/5 text-slate-400 rounded-full flex items-center justify-center mx-auto border border-slate-500/10">
                    <Inbox className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className={`text-sm font-bold ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                      No {messageSubTab === "active" ? "Active" : "Resolved"} Inquiries Found
                    </h4>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                      {messageSubTab === "active" 
                        ? "Great job! All incoming guest queries are currently resolved." 
                        : "No tickets have been officially resolved via response replies yet."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                    {paginatedMessages.map((msg) => {
                      const firstInitial = msg.name ? msg.name.charAt(0).toUpperCase() : "G";
                      
                      return (
                        <div 
                          key={msg.id} 
                          className={`p-5 rounded-2xl border transition-all duration-300 hover:shadow-lg flex flex-col justify-between space-y-4 h-full relative group ${
                            isDark 
                              ? "bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60" 
                              : "bg-white border-slate-150 shadow-sm hover:border-slate-300 hover:shadow-md"
                          }`}
                        >
                          <div className="space-y-4 flex-1 flex flex-col">
                            {/* Card Top Metadata & Status Row */}
                            <div className="flex items-center justify-between gap-2 border-b border-slate-500/10 pb-3">
                              {/* Status Badge */}
                              <div>
                                {msg.replyText ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                    <span>Resolved</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 animate-pulse">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                    <span>Awaiting Reply</span>
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                <span className={`px-2 py-0.5 text-[9px] font-mono font-bold uppercase rounded ${
                                  isDark ? "bg-slate-850 text-slate-400" : "bg-slate-100 text-slate-500"
                                }`}>
                                  ID: {msg.id.substring(0, 8)}
                                </span>
                                
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirm({ type: "message", id: msg.id, title: `Contact Inquiry from ${msg.name}` })}
                                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer opacity-80 hover:opacity-100"
                                  title="Delete Inquiry Log"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Sender Dossier (Avatar + Name + Time) */}
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center font-black text-sm border ${
                                isDark 
                                  ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" 
                                  : "bg-indigo-50 text-indigo-600 border-indigo-100"
                              }`}>
                                {firstInitial}
                              </div>
                              <div className="space-y-0.5 min-w-0 flex-1">
                                <h4 className={`text-sm font-extrabold tracking-tight truncate font-sans ${isDark ? "text-white" : "text-slate-900"}`} title={msg.name}>
                                  {msg.name}
                                </h4>
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1 font-medium font-sans">
                                  <Calendar className="w-3.5 h-3.5 flex-shrink-0 text-slate-400" />
                                  <span>{new Date(msg.submittedAt).toLocaleString()}</span>
                                </p>
                              </div>
                            </div>

                            {/* Subject Line - Left accent bar */}
                            <div className={`p-3 rounded-xl border-l-3 flex flex-col gap-1 ${
                              isDark 
                                ? "bg-slate-950/40 border-l-[#e31e24] border-y-slate-850 border-r-slate-850 text-slate-200" 
                                : "bg-slate-50 border-l-[#e31e24] border-y-slate-200 border-r-slate-200 text-slate-800 shadow-2xs"
                            }`}>
                              <span className="text-[9px] text-slate-400 uppercase font-sans font-bold tracking-widest">Topic / Subject</span>
                              <span className="text-xs font-bold leading-normal truncate font-sans">{msg.subject || "General Inquiry / Feedback"}</span>
                            </div>

                            {/* Sender Contact details rows */}
                            <div className="grid grid-cols-1 gap-2">
                              {/* Email Row */}
                              <div className={`p-2.5 rounded-xl border flex items-center gap-2 min-w-0 transition-colors ${
                                isDark ? "bg-slate-950/20 border-slate-850/60 hover:bg-slate-950/45" : "bg-slate-50/50 border-slate-200/60 hover:bg-slate-50"
                              }`}>
                                <Mail className="w-4 h-4 flex-shrink-0 text-slate-400 dark:text-slate-500" />
                                <div className="min-w-0 flex-1">
                                  <span className="text-[8px] text-slate-400 dark:text-slate-500 uppercase font-sans font-bold tracking-wider block leading-none mb-0.5">Email Address</span>
                                  <a 
                                    href={`mailto:${msg.email}`} 
                                    className="text-xs font-semibold text-indigo-500 dark:text-indigo-400 hover:underline truncate block font-sans"
                                    title={msg.email}
                                  >
                                    {msg.email}
                                  </a>
                                </div>
                              </div>

                              {/* Phone Row */}
                              <div className={`p-2.5 rounded-xl border flex items-center gap-2 min-w-0 transition-colors ${
                                isDark ? "bg-slate-950/20 border-slate-850/60 hover:bg-slate-950/45" : "bg-slate-50/50 border-slate-200/60 hover:bg-slate-50"
                              }`}>
                                <Phone className="w-4 h-4 flex-shrink-0 text-slate-400 dark:text-slate-500" />
                                <div className="min-w-0 flex-1">
                                  <span className="text-[8px] text-slate-400 dark:text-slate-500 uppercase font-sans font-bold tracking-wider block leading-none mb-0.5">Telephone Connection</span>
                                  {msg.phone ? (
                                    <a 
                                      href={`tel:${msg.phone}`} 
                                      className="text-xs font-semibold text-slate-700 dark:text-slate-300 hover:underline truncate block font-sans"
                                      title={msg.phone}
                                    >
                                      {msg.phone}
                                    </a>
                                  ) : (
                                    <span className="text-xs text-slate-400 italic font-sans block">No telephone specified</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Message Preview */}
                            <div className="space-y-1.5 flex-1 flex flex-col min-h-[70px]">
                              <span className="text-[9px] text-slate-400 dark:text-slate-500 uppercase font-sans font-bold tracking-widest block">Message Payload Preview</span>
                              <div className={`p-3 rounded-xl border text-xs leading-relaxed font-sans text-slate-600 dark:text-slate-300 flex-1 line-clamp-3 select-text ${
                                isDark 
                                  ? "bg-slate-950/30 border-slate-850 text-slate-300" 
                                  : "bg-slate-50/30 border-slate-200 text-slate-700"
                              }`}>
                                {msg.message}
                              </div>
                            </div>
                          </div>

                          {/* ACTION BUTTON FOOTER */}
                          <div className="pt-3 border-t border-slate-500/10">
                            {msg.replyText ? (
                              /* RESOLVED - Instated prominent "View Message" button */
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedInquiryDetail(msg);
                                }}
                                className="w-full justify-center py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-750 rounded-xl text-xs font-bold transition-all duration-300 flex items-center gap-2 border border-transparent shadow-xs cursor-pointer group"
                              >
                                <Eye className="w-4 h-4 text-slate-500 group-hover:scale-110 transition-transform" />
                                <span className="font-sans font-bold tracking-wide">View Message & Logs</span>
                              </button>
                            ) : (
                              /* ACTIVE - Draft Response & Resolve */
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedInquiryDetail(msg);
                                  setActiveReplyId(msg.id);
                                  setReplyContent("");
                                }}
                                className="w-full justify-center py-2.5 bg-[#e31e24] hover:bg-[#c1151a] text-white rounded-xl text-xs font-bold transition-all duration-300 flex items-center gap-2 shadow-xs cursor-pointer group"
                              >
                                <Reply className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                                <span className="font-sans font-bold tracking-wide">Draft Response & Resolve</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* CUSTOM PROFESSIONAL PAGINATION CONTROLLER */}
                  {totalPages > 1 && (
                    <div className={`flex flex-col sm:flex-row items-center justify-between p-4 rounded-2xl border ${
                      isDark ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-150 shadow-xs"
                    } gap-4`}>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Showing <span className="font-bold text-slate-800 dark:text-slate-200">{startIndex + 1}</span> to{" "}
                        <span className="font-bold text-slate-800 dark:text-slate-200">{Math.min(currentList.length, endIndex)}</span> of{" "}
                        <span className="font-bold text-slate-800 dark:text-slate-200">{currentList.length}</span> {messageSubTab === "active" ? "active" : "resolved"} inquiries
                      </p>
                      
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={currentPage === 1}
                          onClick={() => setMessagePage(prev => Math.max(1, prev - 1))}
                          className={`px-3 py-1.5 text-[11px] font-bold rounded-lg border flex items-center gap-1 transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer ${
                            isDark 
                              ? "border-slate-800 text-slate-400 hover:bg-slate-900 bg-slate-950/20" 
                              : "border-slate-200 text-slate-600 hover:bg-slate-100 bg-white"
                          }`}
                        >
                          <ChevronLeft className="w-4 h-4" />
                          <span>Previous</span>
                        </button>
                        
                        <div className="flex items-center gap-1">
                          {Array.from({ length: totalPages }).map((_, idx) => {
                            const p = idx + 1;
                            const isCurrent = p === currentPage;
                            return (
                              <button
                                key={p}
                                type="button"
                                onClick={() => setMessagePage(p)}
                                className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  isCurrent 
                                    ? "bg-[#e31e24] text-white shadow-sm" 
                                    : isDark 
                                      ? "text-slate-400 hover:bg-slate-900" 
                                      : "text-slate-600 hover:bg-slate-100"
                                }`}
                              >
                                {p}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          disabled={currentPage === totalPages}
                          onClick={() => setMessagePage(prev => Math.min(totalPages, prev + 1))}
                          className={`px-3 py-1.5 text-[11px] font-bold rounded-lg border flex items-center gap-1 transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer ${
                            isDark 
                              ? "border-slate-800 text-slate-400 hover:bg-slate-900 bg-slate-950/20" 
                              : "border-slate-200 text-slate-600 hover:bg-slate-100 bg-white"
                          }`}
                        >
                          <span>Next</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

          </div>
        </div>
      </div>

      {/* ======================================= */}
      {/* CUSTOM SECURE DELETE CONFIRMATION MODAL (SANDBOX IMMUNE) */}
      {/* ======================================= */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fadeIn">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-6 ${
            isDark ? "bg-slate-950 border-slate-850" : "bg-white border-slate-150"
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <h3 className={`text-sm font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  Confirm Deletion Action
                </h3>
                <p className={`text-[10px] uppercase font-mono tracking-wider font-extrabold ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Destructive operations registry
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className={`text-xs leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                Are you absolutely sure you want to delete this {
                  deleteConfirm.type === "demand" ? "active recruitment demand" : 
                  deleteConfirm.type === "notice" ? "general notice" : 
                  deleteConfirm.type === "partner" ? "affiliate partner" : 
                  deleteConfirm.type === "gallery" ? "corporate gallery story" : 
                  deleteConfirm.type === "specialization" ? "occupational specialization & trade categories" : 
                  "executive team member"
                }?
              </p>
              <div className={`p-3.5 rounded-xl border text-xs font-mono font-bold leading-relaxed break-words ${
                isDark ? "bg-slate-900/60 border-slate-850 text-slate-100" : "bg-slate-50 border-slate-205 text-slate-900"
              }`}>
                {deleteConfirm.title}
              </div>
              <p className="text-[10px] text-red-500 font-extrabold">
                * Warning: This action is permanent and cannot be undone.
              </p>
            </div>

            {deleteConfirm.type === "specialization" && (
              <div className="space-y-2">
                <label className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                  Administrator Password Required
                </label>
                <div className="relative">
                  <input
                    type={showDeletePassword ? "text" : "password"}
                    value={deletePassword}
                    onChange={(e) => {
                      setDeletePassword(e.target.value);
                      setDeletePasswordError("");
                    }}
                    placeholder="Enter password to authorize deletion"
                    className={`w-full p-3 pr-10 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-red-500 ${
                      isDark 
                        ? "bg-slate-900 border-slate-800 text-white placeholder-slate-600 focus:border-red-500" 
                        : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-red-500"
                    }`}
                    disabled={isVerifyingDeletePassword}
                  />
                  <button
                    type="button"
                    onClick={() => setShowDeletePassword(!showDeletePassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-250 transition-colors"
                  >
                    {showDeletePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {deletePasswordError && (
                  <p className="text-xs text-red-500 font-medium flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{deletePasswordError}</span>
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className={`py-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isDark 
                    ? "border-slate-800 text-slate-400 bg-slate-900/40 hover:bg-slate-900 hover:text-white" 
                    : "border-slate-205 text-slate-600 bg-slate-50 hover:bg-slate-100"
                }`}
                disabled={isVerifyingDeletePassword}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const { type, id } = deleteConfirm;
                  if (type === "specialization") {
                    if (!deletePassword) {
                      setDeletePasswordError("Please enter your administrator password.");
                      return;
                    }
                    setIsVerifyingDeletePassword(true);
                    setDeletePasswordError("");
                    try {
                      const token = sessionStorage.getItem("asialink_admin_token");
                      const res = await fetch("/api/admin/verify-password", {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                          "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify({ password: deletePassword })
                      });
                      const data = await res.json();
                      if (res.ok && data.success) {
                        setIsVerifyingDeletePassword(false);
                        setDeleteConfirm(null);
                        await deleteSpecialization(id);
                      } else {
                        setDeletePasswordError(data.error || "Incorrect administrator password.");
                        setIsVerifyingDeletePassword(false);
                        return;
                      }
                    } catch (err: any) {
                      setDeletePasswordError(`Verification failed: ${err.message}`);
                      setIsVerifyingDeletePassword(false);
                      return;
                    }
                  } else {
                    setDeleteConfirm(null);
                    if (type === "demand") {
                      await deleteDemand(id);
                    } else if (type === "notice") {
                      await deleteNotice(id);
                    } else if (type === "member") {
                      await deleteMember(id);
                    } else if (type === "application") {
                      await deleteApplication(id);
                    } else if (type === "message") {
                      await deleteMessage(id);
                    } else if (type === "gallery") {
                      await deleteGalleryItem(id);
                    } else if (type === "partner") {
                      await deletePartner(id);
                    }
                  }
                }}
                className="py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5 disabled:opacity-50"
                disabled={isVerifyingDeletePassword}
              >
                {isVerifyingDeletePassword ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <span>Confirm Delete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================= */}
      {/* CUSTOM ADMIN PASSWORD VERIFICATION MODAL */}
      {/* ======================================= */}
      {pendingSiteSetupSave && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fadeIn">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-6 ${
            isDark ? "bg-slate-950 border-slate-850 text-white" : "bg-white border-slate-150 text-slate-900"
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`text-sm font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  Administrator Verification
                </h3>
                <p className={`text-[10px] uppercase font-mono tracking-wider font-extrabold ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Security authorization required
                </p>
              </div>
            </div>

            <form onSubmit={handleVerifyAndSaveSiteSetup} className="space-y-4">
              <div className="space-y-2">
                <p className={`text-xs leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                  You are saving changes to the <strong className="text-amber-500">
                    {pendingSiteSetupSave.type === "specialization" ? "Occupational Specializations" : (
                      pendingSiteSetupSave.section === "benchmark" ? "Ethical Sourced Mobilization Benchmark" :
                      pendingSiteSetupSave.section === "procedures" ? "Sourcing & Orientation Procedures" :
                      pendingSiteSetupSave.section === "partner-us" ? "Why Partner With Us Settings" :
                      pendingSiteSetupSave.section === "privacy-policy" ? "Privacy Policy" :
                      pendingSiteSetupSave.section === "terms-conditions" ? "Terms & Conditions" :
                      pendingSiteSetupSave.section === "csr" ? "Corporate Social Responsibility (CSR)" :
                      pendingSiteSetupSave.section === "services-workflow" ? "Services & Deployment Workflow" :
                      pendingSiteSetupSave.section === "office-hours" ? "Office Hours Settings" :
                      pendingSiteSetupSave.section === "mobile-apps" ? "Mobile Application Manager" : "Site Setup Section"
                    )}
                  </strong> module. Please enter your administrator password to authorize this action.
                </p>

                <div className="relative">
                  <input
                    type={showSiteSetupPassword ? "text" : "password"}
                    value={siteSetupPassword}
                    onChange={(e) => {
                      setSiteSetupPassword(e.target.value);
                      setSiteSetupPasswordError("");
                    }}
                    placeholder="Enter administrator password"
                    className={`w-full p-3 pr-10 rounded-xl border text-xs outline-none focus:ring-1 focus:ring-amber-500 ${
                      isDark 
                        ? "bg-slate-900 border-slate-800 text-white placeholder-slate-600 focus:border-amber-500" 
                        : "bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400 focus:border-amber-500"
                    }`}
                    disabled={isVerifyingSiteSetupPassword}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowSiteSetupPassword(!showSiteSetupPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {showSiteSetupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {siteSetupPasswordError && (
                  <p className="text-xs text-red-500 font-medium flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{siteSetupPasswordError}</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingSiteSetupSave(null)}
                  className={`py-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    isDark 
                      ? "border-slate-800 text-slate-400 bg-slate-900/40 hover:bg-slate-900 hover:text-white" 
                      : "border-slate-205 text-slate-600 bg-slate-50 hover:bg-slate-100"
                  }`}
                  disabled={isVerifyingSiteSetupPassword}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  disabled={isVerifyingSiteSetupPassword}
                >
                  {isVerifyingSiteSetupPassword ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Authorize Save</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOM SUBSCRIBER DELETION CONFIRMATION MODAL */}
      {subscriberToDelete && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fadeIn">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-6 ${
            isDark ? "bg-slate-950 border-slate-850" : "bg-white border-slate-150"
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <h3 className={`text-sm font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  Confirm Subscriber Deletion
                </h3>
                <p className={`text-[10px] uppercase font-mono tracking-wider font-extrabold ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Subscriber profile removal
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className={`text-xs leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                Are you sure you want to permanently delete this subscriber? They will be removed from the email alerting system and a notification email will be dispatched.
              </p>
              <div className={`p-3.5 rounded-xl border text-xs font-mono font-bold leading-relaxed break-words ${
                isDark ? "bg-slate-900/60 border-slate-850 text-slate-100" : "bg-slate-50 border-slate-205 text-slate-900"
              }`}>
                {subscribers.find(s => s.id === subscriberToDelete)?.email || "Loading subscriber..."}
              </div>
              <p className="text-[10px] text-red-500 font-extrabold">
                * Warning: This action is permanent and cannot be undone.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSubscriberToDelete(null)}
                className={`py-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isDark 
                    ? "border-slate-800 text-slate-400 bg-slate-900/40 hover:bg-slate-900 hover:text-white" 
                    : "border-slate-205 text-slate-600 bg-slate-50 hover:bg-slate-100"
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitDeleteSubscriber}
                className="py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all cursor-pointer shadow-md flex items-center justify-center"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM SUBSCRIBER BANNING CONFIRMATION MODAL */}
      {subscriberToBan && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fadeIn">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-6 ${
            isDark ? "bg-slate-950 border-slate-850" : "bg-white border-slate-150"
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-yellow-500/10 text-yellow-500 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className={`text-sm font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  Ban Subscriber &amp; Notify
                </h3>
                <p className={`text-[10px] uppercase font-mono tracking-wider font-extrabold ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Suspension configuration
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <p className={`text-xs leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                Are you sure you want to suspend email alerts for this subscriber? An email notice will be dispatched explaining the action.
              </p>
              <div className={`p-3.5 rounded-xl border text-xs font-mono font-bold leading-relaxed break-words ${
                isDark ? "bg-slate-900/60 border-slate-850 text-slate-100" : "bg-slate-50 border-slate-205 text-slate-900"
              }`}>
                {subscribers.find(s => s.id === subscriberToBan)?.email || "Loading subscriber..."}
              </div>

              <div className="space-y-1.5">
                <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-750"}`}>
                  Reason for suspension (optional)
                </label>
                <textarea
                  rows={2}
                  value={banReasonText}
                  onChange={(e) => setBanReasonText(e.target.value)}
                  placeholder="e.g. Inactive email address, repeated bounces, or administrative policy violations."
                  className={`w-full p-2.5 rounded-lg border text-xs outline-none ${
                    isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                  }`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSubscriberToBan(null)}
                className={`py-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isDark 
                    ? "border-slate-800 text-slate-400 bg-slate-900/40 hover:bg-slate-900 hover:text-white" 
                    : "border-slate-205 text-slate-600 bg-slate-50 hover:bg-slate-100"
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitBanSubscriber}
                className="py-3 rounded-xl bg-yellow-600 hover:bg-yellow-700 text-white text-xs font-bold transition-all cursor-pointer shadow-md flex items-center justify-center"
              >
                Suspend &amp; Notify
              </button>
            </div>
          </div>
        </div>
      )}


      {/* CUSTOM ADMINISTRATOR PASSWORD VERIFICATION MODAL */}
      {passwordPrompt.isOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xs animate-fadeIn">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-5 ${
            isDark ? "bg-slate-950 border-slate-850" : "bg-white border-slate-150"
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className={`text-sm font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  {passwordPrompt.title}
                </h3>
                <p className={`text-[10px] uppercase font-mono tracking-wider font-extrabold ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Security Verification Required
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <p className={`text-xs leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                {passwordPrompt.description}
              </p>

              <div className="space-y-1.5">
                <label className={`text-[10px] font-mono tracking-wider block ${isDark ? "text-slate-400" : "text-slate-750"}`}>
                  Administrator Password
                </label>
                <input
                  type="password"
                  value={promptInputPassword}
                  onChange={(e) => {
                    setPromptInputPassword(e.target.value);
                    if (promptError) setPromptError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      passwordPrompt.onConfirm(promptInputPassword);
                    }
                  }}
                  placeholder="Enter administrator password"
                  className={`w-full p-2.5 rounded-lg border text-xs outline-none ${
                    isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-205 text-slate-900"
                  }`}
                  autoFocus
                />
                {promptError && (
                  <p className="text-[10px] text-rose-500 font-extrabold">
                    * {promptError}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={passwordPrompt.onCancel}
                className={`py-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isDark 
                    ? "border-slate-800 text-slate-400 bg-slate-900/40 hover:bg-slate-900 hover:text-white" 
                    : "border-slate-205 text-slate-600 bg-slate-50 hover:bg-slate-100"
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => passwordPrompt.onConfirm(promptInputPassword)}
                className="py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all cursor-pointer shadow-md flex items-center justify-center"
              >
                Verify &amp; Proceed
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
