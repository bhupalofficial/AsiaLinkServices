import React, { useState } from "react";
import { Users, ShieldAlert, Sparkles, UserCircle, Mail, Phone, X } from "lucide-react";
import { TeamMember } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface OrgChartProps {
  primaryBg: string;
  accentText: string;
  cardBg: string;
  themeId: string;
  teamMembers: TeamMember[];
}

export default function OrgChart({ primaryBg, accentText, cardBg, themeId, teamMembers }: OrgChartProps) {
  const isDark = themeId === "dark";
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);

  return (
    <div id="org-chart-wrapper" className="w-full space-y-10">
      
      {/* Dynamic Team Members Grid (Responsive column layout: 2 columns on mobile, 3 on medium, 4 on large) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
        {teamMembers.map((member) => (
          <div
            key={member.id}
            onClick={() => setSelectedMember(member)}
            className={`p-3.5 sm:p-6 rounded-2xl border transition-all duration-300 flex flex-col items-center text-center space-y-3 sm:space-y-4 group hover:shadow-lg cursor-pointer ${
              isDark
                ? "bg-slate-900/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60"
                : "bg-white border-slate-200/90 shadow-sm hover:border-[#0073aa]/30 hover:bg-slate-50/40"
            }`}
          >
            {/* Picture block */}
            <div className="relative w-20 h-20 sm:w-28 sm:h-28 rounded-xl sm:rounded-2xl overflow-hidden shadow-md shrink-0 border border-slate-200/40">
              {member.photoUrl ? (
                <img
                  src={member.photoUrl}
                  alt={member.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className={`w-full h-full flex flex-col items-center justify-center font-mono font-bold text-xl sm:text-2xl ${
                  isDark 
                    ? "bg-gradient-to-br from-slate-800 to-slate-950 text-sky-400" 
                    : "bg-gradient-to-br from-slate-100 to-slate-200 text-[#0073aa]"
                }`}>
                  {(member.name || "").split(" ").filter(Boolean).map(n => n[0] || "").join("")}
                </div>
              )}
            </div>

            {/* Profile data - only showing name and role/designation */}
            <div className="space-y-1 sm:space-y-1.5 w-full">
              <h5 className={`text-xs sm:text-base font-extrabold tracking-tight line-clamp-2 min-h-[2rem] sm:min-h-0 ${isDark ? "text-white" : "text-slate-900"}`}>
                {member.name}
              </h5>
              <span className={`text-[10px] sm:text-xs font-semibold px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded inline-block font-sans max-w-full truncate ${
                isDark 
                  ? "bg-sky-400/10 text-sky-400 border border-sky-400/10" 
                  : "bg-sky-50 text-[#0073aa] border border-sky-200/40"
              }`}>
                {member.role}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Detail Modal Popup */}
      <AnimatePresence>
        {selectedMember && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedMember(null)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
            />

            {/* Modal Content - Big, spacious, highly-polished popup card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.15 }}
              className={`relative w-full max-w-4xl rounded-3xl border shadow-2xl overflow-y-auto max-h-[90vh] md:max-h-[95vh] ${
                isDark
                  ? "bg-[#0b1329] border-slate-800/80 text-white"
                  : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              {/* Decorative accent top line */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-600 via-[#0073aa] to-cyan-400 z-30" />

              {/* Close Button */}
              <button
                onClick={() => setSelectedMember(null)}
                className={`absolute top-4 right-4 md:top-5 md:right-5 z-40 p-2 rounded-xl transition-all ${
                  isDark
                    ? "bg-slate-900/60 hover:bg-slate-800 text-slate-400 hover:text-white"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900"
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-0 md:divide-x md:divide-slate-500/10 h-full">
                {/* Left Visual Column (6 cols for bigger photo) */}
                <div className={`md:col-span-6 p-6 sm:p-8 md:p-10 flex flex-col items-center justify-center text-center ${
                  isDark ? "bg-slate-950/20" : "bg-slate-50/50"
                }`}>
                  <div className="relative w-48 h-48 sm:w-64 sm:h-64 md:w-76 md:h-76 lg:w-[360px] lg:h-[360px] rounded-2xl overflow-hidden shadow-xl border-2 border-white dark:border-slate-800 shrink-0">
                    {selectedMember.photoUrl ? (
                      <img
                        src={selectedMember.photoUrl}
                        alt={selectedMember.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className={`w-full h-full flex flex-col items-center justify-center font-mono font-bold text-5xl md:text-6xl ${
                        isDark 
                          ? "bg-gradient-to-br from-slate-800 to-slate-950 text-cyan-400" 
                          : "bg-gradient-to-br from-slate-100 to-slate-200 text-[#0073aa]"
                      }`}>
                        {(selectedMember.name || "").split(" ").filter(Boolean).map(n => n[0] || "").join("")}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Details Column (6 cols) */}
                <div className="md:col-span-6 p-6 sm:p-8 md:p-10 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="space-y-1.5">
                      <h4 className={`text-2xl md:text-3xl font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                        {selectedMember.name}
                      </h4>
                      <p className={`text-sm md:text-base font-semibold ${isDark ? "text-cyan-400" : "text-[#0073aa]"}`}>
                        {selectedMember.role}
                      </p>
                    </div>

                    {/* Divider */}
                    <div className="h-px bg-slate-500/10" />

                    {/* Short Description */}
                    <div className="space-y-2">
                      <h5 className={`text-xs font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                        Professional Biography
                      </h5>
                      {selectedMember.shortDescription ? (
                        <p className={`text-sm md:text-base leading-relaxed font-sans ${
                          isDark ? "text-slate-300" : "text-slate-700"
                        }`}>
                          {selectedMember.shortDescription}
                        </p>
                      ) : (
                        <p className={`text-sm leading-relaxed italic font-sans ${
                          isDark ? "text-slate-500" : "text-slate-450"
                        }`}>
                          No professional biography provided yet for this executive officer.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Footer details & Contacts */}
                  <div className="space-y-4">
                    <div className="h-px bg-slate-500/10" />
                    
                    <div className="grid grid-cols-1 gap-3">
                      {selectedMember.email && (
                        <div className="flex items-center gap-3 text-sm font-sans">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isDark ? "bg-slate-900 text-cyan-400" : "bg-slate-100 text-[#0073aa]"
                          }`}>
                            <Mail className="w-4 h-4" />
                          </div>
                          <div className="flex flex-col">
                            <span className={`text-[10px] font-mono uppercase tracking-wider ${isDark ? "text-slate-500" : "text-slate-400"}`}>Email Address</span>
                            <a
                              href={`mailto:${selectedMember.email}`}
                              className={`hover:underline break-all font-medium transition-colors ${isDark ? "text-slate-250 hover:text-cyan-400" : "text-slate-850 hover:text-[#0073aa]"}`}
                            >
                              {selectedMember.email}
                            </a>
                          </div>
                        </div>
                      )}

                      {selectedMember.phone && (
                        <div className="flex items-center gap-3 text-sm font-sans">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isDark ? "bg-slate-900 text-cyan-400" : "bg-slate-100 text-[#0073aa]"
                          }`}>
                            <Phone className="w-4 h-4" />
                          </div>
                          <div className="flex flex-col">
                            <span className={`text-[10px] font-mono uppercase tracking-wider ${isDark ? "text-slate-500" : "text-slate-400"}`}>Direct Contact</span>
                            <a
                              href={`tel:${selectedMember.phone}`}
                              className={`hover:underline font-medium transition-colors ${isDark ? "text-slate-250 hover:text-cyan-400" : "text-slate-850 hover:text-[#0073aa]"}`}
                            >
                              {selectedMember.phone}
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Security Advisory footer sub-block */}
      <div className={`p-6 rounded-2xl border backdrop-blur-md flex flex-col md:flex-row gap-4 items-start md:items-center justify-between ${
        isDark 
          ? "border-slate-800/60 bg-slate-950/40" 
          : "border-slate-200 bg-slate-50 shadow-xs"
      }`}>
        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
            isDark ? "bg-cyan-500/10 text-cyan-400" : "bg-cyan-50 text-[#0073aa]"
          }`}>
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h6 className={`text-xs font-bold uppercase tracking-wider ${isDark ? "text-slate-250" : "text-slate-900"}`}>
              EXECUTIVE BOARD PRIVACY PROTOCOL
            </h6>
            <p className={`text-[11px] leading-relaxed max-w-2xl font-sans ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Standing assemblies and technical division staff registries are updated and managed securely under Nepalese foreign staffing transparency laws. Any modification is subject to audit logs.
            </p>
          </div>
        </div>
        <div className={`text-[11px] font-mono shrink-0 ${isDark ? "text-cyan-400" : "text-[#0073aa]"}`}>
          Licensed Officers Verification
        </div>
      </div>

    </div>
  );
}
