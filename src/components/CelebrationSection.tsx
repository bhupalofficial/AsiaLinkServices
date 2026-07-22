import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Cake, Sparkles, Award, Calendar, Heart, ShieldAlert } from "lucide-react";
import { CMSData, TeamMember } from "../types";

interface CelebrationSectionProps {
  cmsData: CMSData;
  isDark: boolean;
}

export default function CelebrationSection({ cmsData, isDark }: CelebrationSectionProps) {
  const [activeCelebrations, setActiveCelebrations] = useState<Array<{
    type: "anniversary" | "chairman" | "member";
    member?: TeamMember;
  }>>([]);
  
  // Email sending states
  const [emailStatus, setEmailStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [emailMessage, setEmailMessage] = useState("");

  // Balloons and Sparks lists
  const [balloons, setBalloons] = useState<Array<{ id: number; left: number; color: string; delay: number; scale: number; speed: number }>>([]);
  const [sparks, setSparks] = useState<Array<{ id: number; left: number; top: number; size: number; color: string; angle: number; speed: number }>>([]);

  // Years of Excellence calculation
  const establishedDateStr = cmsData.establishedDate || "1998-08-23";
  const establishedYear = new Date(establishedDateStr).getFullYear() || 1998;
  const currentYear = new Date().getFullYear();
  const yearsOfExcellence = currentYear - establishedYear;

  const getFormattedEstDate = () => {
    const parts = establishedDateStr.split("-");
    if (parts.length === 3) {
      const year = parts[0];
      const monthIndex = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      if (monthIndex >= 0 && monthIndex < 12) {
        return `Est. ${monthNames[monthIndex]} ${day}, ${year}`;
      }
    }
    return "Est. August 23, 1998";
  };

  // Detect special days in real-time
  useEffect(() => {
    const list: Array<{ type: "anniversary" | "chairman" | "member"; member?: TeamMember }> = [];
    const today = new Date();
    const currentMonth = today.getMonth() + 1; // 1-12
    const currentDate = today.getDate();

    // 1. Check Company Anniversary: Aug 23 (8-23). Must preview till one week (7 days inclusive)
    const estParts = establishedDateStr.split("-");
    if (estParts.length === 3) {
      const estMonth = parseInt(estParts[1], 10);
      const estDay = parseInt(estParts[2], 10);
      
      // Calculate start of day at midnight for today, this year's anniversary, and last year's
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);
      const annivThisYear = new Date(today.getFullYear(), estMonth - 1, estDay, 0, 0, 0, 0);
      const annivLastYear = new Date(today.getFullYear() - 1, estMonth - 1, estDay, 0, 0, 0, 0);
      
      const msPerDay = 24 * 60 * 60 * 1000;
      const diffThisYear = (todayStart.getTime() - annivThisYear.getTime()) / msPerDay;
      const diffLastYear = (todayStart.getTime() - annivLastYear.getTime()) / msPerDay;

      // Active for 7 days (0 to 6 days after anniversary inclusive)
      if ((diffThisYear >= 0 && diffThisYear < 7) || (diffLastYear >= 0 && diffLastYear < 7)) {
        list.push({ type: "anniversary" });
      }
    }

    // 2. Check Chairman's Birthday (exactly 1 day)
    const chairman = cmsData.chairmanMessage;
    if (chairman && chairman.dob) {
      const chairParts = chairman.dob.split("-");
      if (chairParts.length === 3) {
        const cMonth = parseInt(chairParts[1], 10);
        const cDay = parseInt(chairParts[2], 10);
        if (currentMonth === cMonth && currentDate === cDay) {
          list.push({ type: "chairman" });
        }
      }
    }

    // 3. Check Team Members birthdays (exactly 1 day)
    const staff = cmsData.teamMembers || [];
    for (const member of staff) {
      if (member.dob) {
        const dobParts = member.dob.split("-");
        if (dobParts.length === 3) {
          const mMonth = parseInt(dobParts[1], 10);
          const mDay = parseInt(dobParts[2], 10);
          if (currentMonth === mMonth && currentDate === mDay) {
            // Found a birthday!
            if (member.role.toLowerCase().includes("chairman")) {
              if (!list.some(item => item.type === "chairman")) {
                list.push({ type: "chairman" });
              }
            } else {
              list.push({ type: "member", member });
            }
          }
        }
      }
    }

    setActiveCelebrations(list);
  }, [cmsData, establishedDateStr]);

  // Generate festive balloons & sparks when celebrating
  useEffect(() => {
    if (activeCelebrations.length === 0) {
      setBalloons([]);
      setSparks([]);
      return;
    }

    // Generate floating balloons
    const balloonColors = [
      "rgba(227, 30, 36, 0.7)",  // Crimson
      "rgba(14, 165, 233, 0.7)", // Sky Blue
      "rgba(245, 158, 11, 0.7)", // Amber
      "rgba(16, 185, 129, 0.7)", // Emerald
      "rgba(139, 92, 246, 0.7)", // Purple
      "rgba(236, 72, 153, 0.7)"  // Pink
    ];

    const initialBalloons = Array.from({ length: 18 }).map((_, idx) => ({
      id: idx,
      left: Math.random() * 92 + 4, // % left
      color: balloonColors[Math.random() * balloonColors.length | 0],
      delay: Math.random() * 6,
      scale: Math.random() * 0.4 + 0.8,
      speed: Math.random() * 4 + 8 // Seconds to float up
    }));
    setBalloons(initialBalloons);

    // Generate floating sparks
    const sparkColors = ["#ef4444", "#38bdf8", "#fbbf24", "#34d399", "#a78bfa", "#f472b6"];
    const initialSparks = Array.from({ length: 30 }).map((_, idx) => ({
      id: idx,
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: Math.random() * 3 + 2,
      color: sparkColors[Math.random() * sparkColors.length | 0],
      angle: Math.random() * 360,
      speed: Math.random() * 2 + 1
    }));
    setSparks(initialSparks);

    // Automatically trigger SMTP email notification based on rules
    activeCelebrations.forEach((cel) => {
      if (cel.type === "anniversary") {
        triggerAnniversaryEmails();
      } else if (cel.type === "member" && cel.member) {
        triggerBirthdayEmail(cel.member);
      }
    });
  }, [activeCelebrations]);

  const triggerAnniversaryEmails = async () => {
    // Prevent double sending if already dispatched this session
    const key = `anniversary_email_sent_${currentYear}`;
    if (localStorage.getItem(key)) {
      setEmailStatus("success");
      setEmailMessage("Anniversary gratitude letters already dispatched to all executive staff.");
      return;
    }

    // Set immediately to prevent multiple triggers from React's rapid rerenders/StrictMode
    localStorage.setItem(key, "true");
    setEmailStatus("sending");
    try {
      const response = await fetch("/api/celebration/anniversary-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ years: yearsOfExcellence })
      });
      const data = await response.json();
      if (data.success) {
        setEmailStatus("success");
        setEmailMessage(data.simulated ? "Simulated: Anniversary congratulations delivered." : "Success: Anniversary letters dispatched to all executive staff.");
      } else {
        localStorage.removeItem(key); // Clear so they can retry
        setEmailStatus("error");
        setEmailMessage(data.error || "Failed to dispatch email broadcasts.");
      }
    } catch (err: any) {
      localStorage.removeItem(key); // Clear so they can retry
      setEmailStatus("error");
      setEmailMessage("Network error during email dispatch.");
    }
  };

  const triggerBirthdayEmail = async (member: TeamMember) => {
    if (!member.email) {
      setEmailStatus("error");
      setEmailMessage(`Cannot send birthday email: ${member.name} has no email configured.`);
      return;
    }

    // Prevent double sending
    const key = `birthday_email_sent_${member.id}_${currentYear}`;
    if (localStorage.getItem(key)) {
      setEmailStatus("success");
      setEmailMessage(`Birthday greeting already dispatched to ${member.name}.`);
      return;
    }

    // Set immediately to prevent multiple triggers from React's rapid rerenders/StrictMode
    localStorage.setItem(key, "true");
    setEmailStatus("sending");
    try {
      const response = await fetch("/api/celebration/birthday-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: member.email, name: member.name, role: member.role })
      });
      const data = await response.json();
      if (data.success) {
        setEmailStatus("success");
        setEmailMessage(data.simulated ? "Simulated: Birthday greetings logged." : `Birthday congratulations dispatched to ${member.name}.`);
      } else {
        localStorage.removeItem(key); // Clear so they can retry
        setEmailStatus("error");
        setEmailMessage(data.error || "Failed to dispatch birthday congratulations.");
      }
    } catch (err) {
      localStorage.removeItem(key); // Clear so they can retry
      setEmailStatus("error");
      setEmailMessage("Network error during birthday email dispatch.");
    }
  };

  if (activeCelebrations.length === 0) return null;

  return (
    <div 
      id="celebration-sensation-bar" 
      className={`relative overflow-hidden w-full min-h-screen flex flex-col justify-center py-16 lg:py-24 select-none transition-colors duration-300 ${
        isDark 
          ? "border-cyan-500/10 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-white" 
          : "border-rose-200/60 bg-gradient-to-r from-rose-50/95 via-amber-50/95 to-rose-50/90 text-slate-900"
      }`}
    >
      
      {/* 1. Flying Balloons Overlay (Framer Motion Animation) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
        {balloons.map((balloon) => (
          <motion.div
            key={balloon.id}
            initial={{ y: "110%", opacity: 0, x: 0 }}
            animate={{
              y: "-120%",
              opacity: [0, 1, 1, 0.8, 0],
              x: [0, Math.sin(balloon.id) * 40, -Math.sin(balloon.id) * 30, Math.sin(balloon.id) * 20]
            }}
            transition={{
              duration: balloon.speed,
              delay: balloon.delay,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="absolute rounded-full flex flex-col items-center"
            style={{
              left: `${balloon.left}%`,
              width: `${24 * balloon.scale}px`,
              height: `${30 * balloon.scale}px`,
              backgroundColor: balloon.color,
              boxShadow: "inset -4px -6px 12px rgba(0,0,0,0.15), 2px 4px 6px rgba(0,0,0,0.1)"
            }}
          >
            {/* Balloon knot */}
            <div 
              className="absolute bottom-[-3px] w-2 h-2 rotate-45"
              style={{ backgroundColor: balloon.color }}
            />
            {/* Balloon string */}
            <div className="absolute bottom-[-18px] w-[1px] h-4 bg-slate-400 opacity-60" />
          </motion.div>
        ))}
      </div>
 
      {/* 2. Spark particles overlay */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        {sparks.map((spark) => (
          <motion.div
            key={spark.id}
            initial={{ opacity: 0.2, scale: 0.5 }}
            animate={{
              opacity: [0.2, 1, 0.2],
              scale: [0.8, 1.2, 0.8],
              y: [0, -10, 10, 0],
              x: [0, 8, -8, 0]
            }}
            transition={{
              duration: spark.speed * 2,
              repeat: Infinity,
              ease: "linear"
            }}
            className="absolute rounded-full"
            style={{
              left: `${spark.left}%`,
              top: `${spark.top}%`,
              width: `${spark.size}px`,
              height: `${spark.size}px`,
              backgroundColor: spark.color,
              filter: "blur(0.3px)",
              boxShadow: `0 0 8px ${spark.color}`
            }}
          />
        ))}
      </div>
 
      {/* Main Grid Content */}
      <div className="max-w-[1440px] w-full mx-auto px-6 md:px-8 lg:px-12 relative z-20">
        
        {/* Header Indicator */}
        <div className="flex justify-center mb-10">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold font-mono tracking-widest uppercase border shadow-sm animate-pulse transition-all duration-300 ${
            isDark 
              ? "bg-cyan-950/85 text-cyan-400 border-cyan-800/60" 
              : "bg-rose-100 text-[#e31e24] border-rose-300"
          }`}>
            <Sparkles className={`w-3.5 h-3.5 ${isDark ? "text-cyan-400" : "text-[#e31e24]"}`} />
            <span>Asia Link Anniversary & Celebration Sensation</span>
          </span>
        </div>

        <div className="space-y-16 lg:space-y-24 w-full">
          {activeCelebrations.map((cel, index) => (
            <div 
              key={`${cel.type}-${cel.member?.id || index}`} 
              className={`flex flex-col lg:flex-row items-center gap-10 lg:gap-16 w-full ${
                index > 0 ? "pt-16 border-t border-dashed border-amber-500/20" : ""
              }`}
            >
              {cel.type === "anniversary" && (
                <>
                  {/* Left Side: Years of Excellence Brochure Card */}
                  <div className="w-full lg:w-[40%] flex justify-center shrink-0">
                    <motion.div 
                      initial={{ scale: 0.9, rotate: -2, opacity: 0 }}
                      animate={{ scale: 1, rotate: 0, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 100 }}
                      className={`relative group w-full max-w-[420px] rounded-3xl p-8 overflow-hidden border transition-all duration-500 ${
                        isDark 
                          ? "border-amber-500/40 bg-gradient-to-br from-slate-900 to-slate-950 text-white shadow-2xl shadow-amber-500/15 hover:border-amber-500/60" 
                          : "border-amber-400/50 bg-gradient-to-br from-amber-50 via-orange-100/50 to-amber-100/60 text-slate-800 shadow-xl shadow-amber-500/5 hover:border-amber-500/40"
                      }`}
                    >
                      <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-amber-500/25 blur-2xl" />
                      <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-red-500/25 blur-2xl" />

                      {/* Brochure Certificate Design */}
                      <div className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center text-center relative z-10 ${
                        isDark ? "border-amber-500/30" : "border-amber-500/20"
                      }`}>
                        <Award className={`w-16 h-16 mb-4 animate-bounce ${
                          isDark ? "text-amber-400 drop-shadow-[0_0_15px_rgba(245,158,11,0.5)]" : "text-amber-600 drop-shadow-[0_0_12px_rgba(217,119,6,0.3)]"
                        }`} />
                        
                        <div className="my-3 relative">
                          <h3 className={`text-7xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r filter drop-shadow-lg ${
                            isDark ? "from-amber-300 via-yellow-400 to-amber-500" : "from-amber-600 via-orange-600 to-red-600"
                          }`}>
                            {yearsOfExcellence}
                          </h3>
                          <span className={`text-sm font-mono block tracking-widest uppercase mt-2 font-bold ${
                            isDark ? "text-slate-300" : "text-slate-600"
                          }`}>Years of Excellence</span>
                        </div>

                        <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-amber-500/40 to-transparent my-4" />
                        
                        <p className={`text-sm leading-relaxed font-sans font-semibold ${
                          isDark ? "text-slate-200" : "text-slate-750"
                        }`}>
                          {getFormattedEstDate()}
                        </p>
                        <span className={`text-[11px] font-mono mt-1.5 ${
                          isDark ? "text-slate-400" : "text-slate-500"
                        }`}>Regd: 119/055/056</span>
                      </div>
                    </motion.div>
                  </div>

                  {/* Right Side: Thank you message & email status */}
                  <div className="w-full lg:w-[60%] space-y-6 text-center lg:text-left flex-1 max-w-2xl mx-auto lg:mx-0 lg:max-w-none">
                    <motion.div
                      initial={{ x: 30, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      className="space-y-4"
                    >
                      <h2 className={`text-3xl lg:text-5xl font-extrabold tracking-tight leading-tight transition-colors duration-300 ${
                        isDark ? "text-white" : "text-slate-950"
                      }`}>
                        Celebrating <span className={`text-transparent bg-clip-text bg-gradient-to-r ${
                          isDark ? "from-cyan-400 to-teal-400" : "from-[#e31e24] to-amber-600"
                        }`}>{yearsOfExcellence} Glorious Years</span> of Trusted Sourcing!
                      </h2>
                      <p className={`text-base lg:text-lg leading-relaxed font-semibold transition-colors duration-300 ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}>
                        Today marks the historic anniversary of our establishment. We extend our deepest, most sincere gratitude to our <b className={isDark ? "text-cyan-400" : "text-[#e31e24]"}>valued global business partners, extraordinary staff, family, friends</b>, and other robust support networks. Thank you for your unwavering trust and partnership throughout this majestic journey.
                      </p>
                    </motion.div>
                  </div>
                </>
              )}

              {cel.type === "chairman" && (
                <>
                  {/* Left Side: Chairman Photo */}
                  <div className="w-full lg:w-[40%] flex justify-center shrink-0">
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="relative flex justify-center max-w-full"
                    >
                      <div className="relative group max-w-full flex justify-center">
                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-rose-500 to-amber-500 opacity-25 blur-xl animate-pulse pointer-events-none" />
                        {cmsData.chairmanMessage?.avatarUrl ? (
                          <img 
                            src={cmsData.chairmanMessage.avatarUrl} 
                            alt={cmsData.chairmanMessage.name || "Chairman"} 
                            className={`relative z-10 w-auto max-w-full h-auto max-h-[50vh] sm:max-h-[60vh] object-cover rounded-2xl border-4 shadow-2xl transition-all duration-300 ${
                              isDark 
                                ? "border-slate-800 ring-4 ring-cyan-950/30" 
                                : "border-white ring-4 ring-rose-200/50"
                            }`}
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className={`relative z-10 w-full rounded-2xl p-16 text-center border-4 shadow-2xl transition-all duration-300 ${
                            isDark ? "border-slate-800 bg-slate-900" : "border-white bg-white"
                          }`}>
                            <Cake className={`w-14 h-14 mx-auto mb-3 animate-bounce ${isDark ? "text-cyan-400" : "text-[#e31e24]"}`} />
                            <span className={`text-xs font-mono font-bold uppercase tracking-wider ${
                              isDark ? "text-slate-300" : "text-slate-750"
                            }`}>Managing Chairman</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </div>

                  {/* Right Side: Wishes from Family */}
                  <div className="w-full lg:w-[60%] space-y-6 text-center lg:text-left flex-1 max-w-2xl mx-auto lg:mx-0 lg:max-w-none">
                    <motion.div
                      initial={{ x: 30, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      className="space-y-4"
                    >
                      <h2 className={`text-3xl lg:text-5xl font-extrabold tracking-tight leading-tight transition-colors duration-300 ${
                        isDark ? "text-white" : "text-slate-950"
                      }`}>
                        Wishing our Visionary Leader, <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#e31e24] to-amber-600 dark:from-cyan-400 dark:to-teal-400">{cmsData.chairmanMessage?.name || "Mr. Meelan Kattel"}</span>, a Glorious Birthday!
                      </h2>
                      <p className={`text-base lg:text-lg leading-relaxed font-semibold transition-colors duration-300 ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}>
                        The entire <b>Asia Link Services Family</b> extends our warmest thoughts and heartfelt wishes to our esteemed Chairman on his special day. May you be blessed with perfect health, outstanding accomplishments, and constant joy as you steer our organization towards the absolute peak of recruitment integrity!
                      </p>
                      
                      <div className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-xl text-sm font-bold shadow-sm transition-colors duration-300 ${
                        isDark 
                          ? "bg-emerald-950/40 border border-emerald-800/40 text-emerald-400" 
                          : "bg-emerald-100 border border-emerald-300 text-emerald-800"
                      }`}>
                        <Heart className={`w-5 h-5 animate-pulse ${isDark ? "text-rose-500 fill-rose-500" : "text-rose-600 fill-rose-600"}`} />
                        <span>Deepest Respect & Greetings from your Sourcing Family!</span>
                      </div>
                    </motion.div>
                  </div>
                </>
              )}

              {cel.type === "member" && cel.member && (
                <>
                  {/* Left Side: Team Member Photo */}
                  <div className="w-full lg:w-[40%] flex justify-center shrink-0">
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="relative flex justify-center max-w-full"
                    >
                      <div className="relative group max-w-full flex justify-center">
                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-cyan-500 to-sky-500 opacity-25 blur-xl animate-pulse pointer-events-none" />
                        {cel.member.photoUrl ? (
                          <img 
                            src={cel.member.photoUrl} 
                            alt={cel.member.name} 
                            className={`relative z-10 w-auto max-w-full h-auto max-h-[50vh] sm:max-h-[60vh] object-cover rounded-2xl border-4 shadow-2xl transition-all duration-300 ${
                              isDark 
                                ? "border-slate-800 ring-4 ring-cyan-950/30" 
                                : "border-white ring-4 ring-cyan-200/50"
                            }`}
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className={`relative z-10 w-full rounded-2xl p-16 text-center border-4 shadow-2xl transition-all duration-300 ${
                            isDark ? "border-slate-800 bg-slate-900" : "border-white bg-white"
                          }`}>
                            <Cake className={`w-14 h-14 mx-auto mb-3 animate-bounce ${isDark ? "text-cyan-400" : "text-cyan-600"}`} />
                            <span className={`text-xs font-mono font-bold uppercase tracking-wider ${
                              isDark ? "text-slate-300" : "text-slate-750"
                            }`}>{cel.member.role}</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </div>

                  {/* Right Side: Wishes & targeted email status */}
                  <div className="w-full lg:w-[60%] space-y-6 text-center lg:text-left flex-1 max-w-2xl mx-auto lg:mx-0 lg:max-w-none">
                    <motion.div
                      initial={{ x: 30, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      className="space-y-4"
                    >
                      <h2 className={`text-3xl lg:text-5xl font-extrabold tracking-tight leading-tight transition-colors duration-300 ${
                        isDark ? "text-white" : "text-slate-950"
                      }`}>
                        Happy Birthday, <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#e31e24] to-amber-600 dark:from-cyan-400 dark:to-teal-400">{cel.member.name}</span>!
                      </h2>
                      <p className={`text-base lg:text-lg leading-relaxed font-semibold transition-colors duration-300 ${
                        isDark ? "text-slate-300" : "text-slate-800"
                      }`}>
                        The entire <b>Asia Link Services Family</b> proudly celebrates our incredible <b>{cel.member.role}</b> on this magnificent day! Your outstanding professionalism, daily energy, and alignment with our goals keep our operations running smoothly. Wishing you a year ahead filled with joy and success!
                      </p>
                    </motion.div>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
