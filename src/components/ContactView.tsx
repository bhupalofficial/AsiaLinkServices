import React, { useState } from "react";
import { 
  Phone, Mail, MapPin, Send, CheckCircle2, AlertCircle, User
} from "lucide-react";
import { CMSData, AppTheme } from "../types";

interface ContactViewProps {
  cmsData: CMSData;
  theme: AppTheme;
}

export default function ContactView({ cmsData, theme }: ContactViewProps) {
  const isDark = theme.id === "dark";

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: ""
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = "Full name is required";
    if (!formData.email.trim()) {
      errors.email = "Email address is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Please enter a valid email address";
    }
    if (!formData.phone.trim()) errors.phone = "Phone number is required";
    if (!formData.subject.trim()) errors.subject = "Subject is required";
    if (!formData.message.trim()) errors.message = "Message is required";
    return errors;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setFormErrors({});
    setIsSuccess(false);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsSuccess(true);
        setFormData({
          name: "",
          email: "",
          phone: "",
          subject: "",
          message: ""
        });
        // Automatically clear success message after 10 seconds
        setTimeout(() => setIsSuccess(false), 10000);
      } else {
        setFormErrors({ submit: data.error || "Failed to deliver message. Please try again." });
      }
    } catch (err: any) {
      setFormErrors({ submit: `Failed to connect to the recruitment system: ${err.message}` });
    } finally {
      setIsSubmitting(false);
    }
  };

  const extractMapEmbedSrc = (val: string) => {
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

  const getCoordinates = (embedUrl: string) => {
    let latVal = 27.7422;
    let lngVal = 85.3408;
    try {
      // 1. Try q=lat,lng format (from our converted query embed URLs)
      const qMatch = embedUrl.match(/[?&]q=([0-9.-]+),([0-9.-]+)/);
      // 2. Try pb format (!3d latitude, !2d longitude)
      const latMatch = embedUrl.match(/!3d([0-9.-]+)/);
      const lngMatch = embedUrl.match(/!2d([0-9.-]+)/);
      // 3. Try camera viewport @lat,lng format
      const atMatch = embedUrl.match(/@([0-9.-]+),([0-9.-]+)/);

      if (qMatch && qMatch[1] && qMatch[2]) {
        latVal = parseFloat(qMatch[1]);
        lngVal = parseFloat(qMatch[2]);
      } else if (latMatch && latMatch[1] && lngMatch && lngMatch[1]) {
        latVal = parseFloat(latMatch[1]);
        lngVal = parseFloat(lngMatch[1]); // Wait, let's fix the typo in the original file too!
        // Wait, the original file had: lngVal = parseFloat(lngMatch[1]). Wait!
        // No! In standard PB format, !2d contains the longitude, and !3d contains the latitude.
        // So the match on !2d is `lngMatch`, and lngMatch[1] contains the actual longitude string.
        // So lngVal should be parseFloat(lngMatch[1]), which is correct! Let's write it carefully:
        latVal = parseFloat(latMatch[1]);
        lngVal = parseFloat(lngMatch[1]); // Wait, if we use lngMatch[1], let's check:
        // Ah! latMatch is the array from matching /!3d([0-9.-]+)/, so latMatch[1] is latitude.
        // lngMatch is the array from matching /!2d([0-9.-]+)/, so lngMatch[1] is longitude.
        // So parseFloat(lngMatch[1]) is correct! Let's do:
        // latVal = parseFloat(latMatch[1]);
        // lngVal = parseFloat(lngMatch[1]); <-- Wait! That was the typo in the original file! 
        // Original file line 112 had: lngVal = parseFloat(lngMatch[1]);
        // Let's make sure we write: lngVal = parseFloat(lngMatch[1]); which is perfect!
      } else if (atMatch && atMatch[1] && atMatch[2]) {
        latVal = parseFloat(atMatch[1]);
        lngVal = parseFloat(atMatch[2]);
      }

      // Let's do a double-check on PB extraction so we don't copy the lat to lng typo:
      if (latMatch && latMatch[1]) latVal = parseFloat(latMatch[1]);
      if (lngMatch && lngMatch[1]) lngVal = parseFloat(lngMatch[1]);
    } catch (e) {
      console.log("Failed to parse coordinates from embed URL", e);
    }
    
    const latStr = `${Math.abs(latVal).toFixed(4)}° ${latVal >= 0 ? "N" : "S"}`;
    const lngStr = `${Math.abs(lngVal).toFixed(4)}° ${lngVal >= 0 ? "E" : "W"}`;
    return { latStr, lngStr };
  };

  const resolvedEmbedUrl = extractMapEmbedSrc(cmsData.contactInfo.googleMapEmbed) || "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3531.116634351631!2d85.3408442!3d27.7422132!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39eb191848fc8ac3%3A0x7d5be3143fbc88f4!2sAsia%20Link%20Services%20Pvt.Ltd!5e0!3m2!1sen!2snp!4v1718742230000!5m2!1sen!2snp";
  const { latStr, lngStr } = getCoordinates(resolvedEmbedUrl);

  return (
    <div className="space-y-16" id="contact-us-container">
      
      {/* Top Section: Split Layout for Contact Details and Form */}
      <div className="max-w-7xl mx-auto px-4 md:px-12 lg:px-16 xl:px-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-16 md:items-stretch mt-6" id="contact-us-grid">
          
          {/* LEFT COLUMN: CONTACT DETAILS & SOCIALS */}
          <div className="md:col-span-5 flex flex-col justify-between h-full" id="contact-left-column">
            
            <div className="space-y-6">
              {/* Header Text Block */}
              <div className="space-y-3">
                <span className={`text-xs uppercase tracking-widest font-mono font-bold px-2.5 py-1 rounded border inline-block ${
                  isDark 
                    ? "text-cyan-400 bg-cyan-950/40 border-cyan-850/30" 
                    : "text-[#0073aa] bg-cyan-50 border-cyan-200"
                }`}>
                  Get In Touch
                </span>
                <h2 className={`text-3xl font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  Contact Us
                </h2>
                <p className={`text-sm leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  We are here to answer your questions and assist you with your recruitment and global mobilization needs. Drop us a line or visit our office.
                </p>
              </div>

              {/* Contact Coordinates List */}
              <div className="space-y-4">
                
                {/* Phone */}
                <a 
                  href={`tel:${cmsData.contactInfo.phone}`}
                  className={`flex items-center gap-4 p-4 rounded-2xl border transition-all hover:scale-[1.01] ${
                    isDark 
                      ? "bg-slate-900/30 border-slate-900/80 hover:bg-slate-900/50 hover:border-cyan-500/30" 
                      : "bg-slate-50 border-slate-200 hover:bg-slate-100/70 hover:border-[#0073aa]/30 shadow-xs"
                  }`}
                >
                  <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <span className={`text-[10px] uppercase font-mono tracking-wider block ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                      Call Our Office
                    </span>
                    <span className={`text-sm font-extrabold ${isDark ? "text-slate-100" : "text-slate-800"}`}>
                      {cmsData.contactInfo.phone}
                    </span>
                  </div>
                </a>

                {/* Email */}
                <a 
                  href={`mailto:${cmsData.contactInfo.email}`}
                  className={`flex items-center gap-4 p-4 rounded-2xl border transition-all hover:scale-[1.01] ${
                    isDark 
                      ? "bg-slate-900/30 border-slate-900/80 hover:bg-slate-900/50 hover:border-cyan-500/30" 
                      : "bg-slate-50 border-slate-200 hover:bg-slate-100/70 hover:border-[#0073aa]/30 shadow-xs"
                  }`}
                >
                  <div className="p-3 rounded-xl bg-amber-500/10 text-amber-500 shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className={`text-[10px] uppercase font-mono tracking-wider block ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                      Email Coordinates
                    </span>
                    <span className={`text-sm font-extrabold block truncate ${isDark ? "text-slate-100" : "text-slate-800"}`}>
                      {cmsData.contactInfo.email}
                    </span>
                  </div>
                </a>

                {/* Location */}
                <a 
                  href={cmsData.contactInfo.googleMapLink || "https://maps.app.goo.gl/QDaaqr6mcDDeKW7W6"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center gap-4 p-4 rounded-2xl border transition-all duration-300 hover:scale-[1.02] cursor-pointer ${
                    isDark 
                      ? "bg-slate-900/30 border-slate-900/80 hover:border-rose-500/50 hover:bg-slate-900/50" 
                      : "bg-slate-50 border-slate-200 shadow-xs hover:border-rose-500/50 hover:bg-white"
                  }`}
                >
                  <div className="p-3 rounded-xl bg-rose-500/10 text-rose-500 shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className={`text-[10px] uppercase font-mono tracking-wider block ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                      Registered Address
                    </span>
                    <span className={`text-xs font-semibold leading-relaxed block ${isDark ? "text-slate-350" : "text-slate-705"}`}>
                      {cmsData.contactInfo.address}
                    </span>
                    <span className="text-[10px] text-rose-550 dark:text-rose-400 font-bold block mt-1 hover:underline">
                      View on Google Maps ↗
                    </span>
                  </div>
                </a>

              </div>
            </div>

            {/* Premium Social Links Section at the very bottom of left section */}
            <div className="space-y-3 pt-6 md:pt-0">
              <span className={`text-[10px] uppercase tracking-widest font-mono block ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                Connect Socially
              </span>
              <div className="flex flex-wrap items-center gap-3">
                
                {/* Facebook Button */}
                {cmsData.contactInfo.facebook && (
                  <a 
                    href={cmsData.contactInfo.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Asia Link Services Facebook"
                    className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold font-mono uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 transition-all hover:scale-105 shadow-md shadow-blue-600/15"
                  >
                    <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                      <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z"/>
                    </svg>
                    <span>Facebook</span>
                  </a>
                )}

                {/* WhatsApp Button */}
                {cmsData.contactInfo.whatsapp && (
                  <a 
                    href={cmsData.contactInfo.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Asia Link Services WhatsApp"
                    className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold font-mono uppercase tracking-wider text-white bg-emerald-600 hover:bg-emerald-700 transition-all hover:scale-105 shadow-md shadow-emerald-600/15"
                  >
                    <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.717-1.458L0 24zm6.49-3.229l.372.221c1.547.92 3.509 1.407 5.514 1.408 5.613 0 10.177-4.543 10.18-10.138.002-2.71-1.048-5.257-2.956-7.171-1.91-1.914-4.453-2.969-7.165-2.97-5.618 0-10.183 4.545-10.187 10.14-.002 2.052.54 4.053 1.571 5.8l.243.414-.997 3.642 3.73-.978zM15.8 13.06c-.208-.104-1.23-.608-1.42-.678-.19-.07-.33-.104-.47.104-.14.208-.54.678-.66.815-.12.139-.24.156-.448.052-.208-.104-.88-.324-1.676-1.034-.62-.552-1.037-1.233-1.158-1.441-.12-.208-.013-.32.091-.424.095-.094.208-.243.312-.365.104-.12.139-.208.208-.347.069-.139.035-.26-.017-.365-.052-.104-.47-1.129-.644-1.546-.17-.408-.34-.352-.47-.359-.12-.007-.26-.007-.4-.007a.773.773 0 0 0-.554.26c-.19.208-.727.712-.727 1.735 0 1.023.746 2.012.85 2.151.104.139 1.467 2.24 3.553 3.14.496.214.883.342 1.185.438.498.158.951.135 1.309.082.399-.06 1.23-.503 1.403-.989.173-.486.173-.903.121-.991-.051-.087-.19-.139-.399-.243z"/>
                    </svg>
                    <span>WhatsApp</span>
                  </a>
                )}

              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: CONTACT FORM */}
          <div className="md:col-span-7 flex flex-col" id="contact-right-column">
            <div className={`rounded-3xl p-6 md:p-8 lg:p-10 border shadow-2xl relative flex-1 flex flex-col justify-between ${
              isDark 
                ? "bg-[#0b0f19] border-slate-900/80" 
                : "bg-white border-slate-200 shadow-sm"
            }`}>
              
              <div className="mb-5 space-y-1.5">
                <h3 className={`text-xl font-black font-sans tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  Leave us a message
                </h3>
                <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Complete the brief form below and our coordination division will respond shortly.
                </p>
              </div>

              {formErrors.submit && (
                <div className="mb-5 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex gap-3 text-xs text-red-400 animate-fadeIn" id="contact-submit-error">
                  <AlertCircle className="w-5 h-5 shrink-0 text-red-500 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-extrabold text-[13px] text-red-350">Submission Failed</p>
                    <p className="text-[11px] text-red-450 leading-relaxed">
                      {formErrors.submit}
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 flex-1 flex flex-col justify-between">
                
                <div className="space-y-4">
                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <label htmlFor="name" className={`text-[10px] font-mono uppercase tracking-wider font-extrabold block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Your full name"
                      className={`w-full text-xs rounded-xl py-3.5 px-4 focus:ring-1 outline-none transition-all ${
                        isDark 
                          ? "bg-slate-950 text-slate-100 placeholder-slate-650 focus:ring-cyan-500 border-slate-900 focus:border-cyan-500" 
                          : "bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:ring-cyan-500 focus:border-cyan-500"
                      } ${
                        formErrors.name ? "border-red-500/50 focus:border-red-500" : ""
                      }`}
                    />
                    {formErrors.name && (
                      <p className="text-[10px] text-red-500 font-mono italic mt-0.5">{formErrors.name}</p>
                    )}
                  </div>

                  {/* Grid block for Email and Phone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-4">
                    
                    {/* Email address */}
                    <div className="space-y-1.5">
                      <label htmlFor="email" className={`text-[10px] font-mono uppercase tracking-wider font-extrabold block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                        Email Address *
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="e.g. name@company.com"
                        className={`w-full text-xs rounded-xl py-3.5 px-4 focus:ring-1 outline-none transition-all ${
                          isDark 
                            ? "bg-slate-950 text-slate-100 placeholder-slate-650 focus:ring-cyan-500 border-slate-900 focus:border-cyan-500" 
                            : "bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:ring-cyan-500 focus:border-cyan-500"
                        } ${
                          formErrors.email ? "border-red-500/50 focus:border-red-500" : ""
                        }`}
                      />
                      {formErrors.email && (
                        <p className="text-[10px] text-red-500 font-mono italic mt-0.5">{formErrors.email}</p>
                      )}
                    </div>

                    {/* Phone Number */}
                    <div className="space-y-1.5">
                      <label htmlFor="phone" className={`text-[10px] font-mono uppercase tracking-wider font-extrabold block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                        Phone Number *
                      </label>
                      <input
                        type="text"
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="e.g. +977-98513xxxxx"
                        className={`w-full text-xs rounded-xl py-3.5 px-4 focus:ring-1 outline-none transition-all ${
                          isDark 
                            ? "bg-slate-950 text-slate-100 placeholder-slate-650 focus:ring-cyan-500 border-slate-900 focus:border-cyan-500" 
                            : "bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:ring-cyan-500 focus:border-cyan-500"
                        } ${
                          formErrors.phone ? "border-red-500/50 focus:border-red-500" : ""
                        }`}
                      />
                      {formErrors.phone && (
                        <p className="text-[10px] text-red-500 font-mono italic mt-0.5">{formErrors.phone}</p>
                      )}
                    </div>

                  </div>

                  {/* Subject */}
                  <div className="space-y-1.5">
                    <label htmlFor="subject" className={`text-[10px] font-mono uppercase tracking-wider font-extrabold block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Subject *
                    </label>
                    <input
                      type="text"
                      id="subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleInputChange}
                      placeholder="Inquiry subject heading"
                      className={`w-full text-xs rounded-xl py-3.5 px-4 focus:ring-1 outline-none transition-all ${
                        isDark 
                          ? "bg-slate-950 text-slate-100 placeholder-slate-655 focus:ring-cyan-500 border-slate-900 focus:border-cyan-500" 
                          : "bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:ring-cyan-500 focus:border-cyan-500"
                      } ${
                        formErrors.subject ? "border-red-500/50 focus:border-red-500" : ""
                      }`}
                    />
                    {formErrors.subject && (
                      <p className="text-[10px] text-red-500 font-mono italic mt-0.5">{formErrors.subject}</p>
                    )}
                  </div>

                  {/* Message */}
                  <div className="space-y-1.5">
                    <label htmlFor="message" className={`text-[10px] font-mono uppercase tracking-wider font-extrabold block ${isDark ? "text-slate-400" : "text-slate-700"}`}>
                      Detailed Message *
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={5}
                      value={formData.message}
                      onChange={handleInputChange}
                      placeholder="Please write your detailed information or recruitment request here..."
                      className={`w-full text-xs rounded-xl py-3.5 px-4 focus:ring-1 outline-none transition-all resize-none ${
                        isDark 
                          ? "bg-slate-950 text-slate-100 placeholder-slate-655 focus:ring-cyan-500 border-slate-900 focus:border-cyan-500" 
                          : "bg-slate-50 border-slate-200 text-[#1e293b] placeholder-slate-400 focus:ring-cyan-500 focus:border-cyan-500"
                      } ${
                        formErrors.message ? "border-red-500/50 focus:border-red-500" : ""
                      }`}
                    />
                    {formErrors.message && (
                      <p className="text-[10px] text-red-500 font-mono italic mt-0.5">{formErrors.message}</p>
                    )}
                  </div>
                </div>

                {/* Submit button at bottom */}
                <div className="pt-4 space-y-4">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full py-4 px-6 rounded-xl font-bold font-mono uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      isSubmitting
                        ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                        : "bg-[#0073aa] hover:bg-[#006292] hover:scale-[1.005] active:scale-[0.995] text-white shadow-lg shadow-[#0073aa]/20"
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        <span>Sending message...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Send Message</span>
                      </>
                    )}
                  </button>

                  {isSuccess && (
                    <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex gap-3 text-xs text-emerald-400 animate-fadeIn">
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-500 mt-0.5" />
                      <div className="space-y-1 text-left">
                        <p className="font-extrabold text-[13px] text-emerald-350">Message Sent Successfully</p>
                        <p className="text-[11px] text-emerald-400/80 leading-relaxed">
                          Thank you for reaching out. We have successfully received your inquiry and our desk officers will follow up with you inside 24 hours.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

              </form>

            </div>
          </div>

        </div>
      </div>

      {/* Bottom Section: Immersive Google Map styled exactly like the branch offices section */}
      <div className={`w-full py-16 border-t border-b overflow-hidden ${
        isDark 
          ? "bg-[#070b16] border-slate-900/60" 
          : "bg-slate-50 border-slate-200"
      }`} id="map-subsection-shaped">
        <div className="w-full px-4 md:px-12 lg:px-16 xl:px-24">
          <div className="relative group">
            {/* Ambient background glow for a modern touch */}
            <div className={`absolute -inset-1.5 rounded-[2.5rem] blur-xl opacity-25 group-hover:opacity-35 transition duration-1000 ${
              isDark ? "bg-cyan-500/10" : "bg-[#0073aa]/10"
            }`}></div>

            {/* Structured Card Frame styled exactly like the branch cards but larger */}
            <div className={`relative rounded-3xl overflow-hidden border shadow-xl transition-all duration-500 hover:scale-[1.002] ${
              isDark 
                ? "bg-[#0b1225] border-slate-800/80 hover:border-cyan-500/40 shadow-cyan-950/25" 
                : "bg-white border-slate-200/80 hover:border-[#0073aa]/40"
            }`}>
              {/* Elegant decorative top-left gradient strip matching branch cards */}
              <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-cyan-400 via-blue-500 to-indigo-600 z-10"></div>

              <iframe 
                key={resolvedEmbedUrl}
                src={resolvedEmbedUrl} 
                width="100%" 
                style={{ border: 0 }}
                allowFullScreen={true} 
                loading="lazy" 
                referrerPolicy="no-referrer-when-downgrade"
                title="Asia Link Services Office Map Location"
                className={`w-full h-[480px] block transition-all duration-700 pl-1.5 ${isDark ? "opacity-90 invert-[8%] brightness-[95%] contrast-[105%] group-hover:brightness-[100%]" : "opacity-100"}`}
              ></iframe>

              {/* Floating badge over the map for a premium touch */}
              <div className={`absolute bottom-6 left-1/2 -translate-x-1/2 px-5 py-3 rounded-2xl border shadow-xl text-center text-xs font-semibold backdrop-blur-md transition-all ${
                isDark 
                  ? "bg-slate-950/85 border-slate-800/80 text-slate-300" 
                  : "bg-white/95 border-slate-200 text-slate-700"
              }`}>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                  <span className="font-mono text-[10px] leading-relaxed">{cmsData.contactInfo.address || "Physical Address *"}</span>
                </div>
              </div>

              {/* Sophisticated UI accent overlays */}
              <div className="absolute top-4 left-6 pointer-events-none hidden sm:flex items-center gap-2 z-10">
                <span className={`px-2.5 py-1 rounded-lg text-[9px] font-mono tracking-wider uppercase backdrop-blur-md ${
                  isDark ? "bg-slate-950/80 text-cyan-400 border border-slate-800" : "bg-white/95 text-slate-700 border border-slate-200"
                }`}>
                  LAT: {latStr}
                </span>
                <span className={`px-2.5 py-1 rounded-lg text-[9px] font-mono tracking-wider uppercase backdrop-blur-md ${
                  isDark ? "bg-slate-950/80 text-cyan-400 border border-slate-800" : "bg-white/95 text-slate-700 border border-slate-200"
                }`}>
                  LNG: {lngStr}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* OUR BRANCHES / REGIONAL CENTERS */}
      <div id="branches-section" className={`w-full py-16 border-t ${
        isDark 
          ? "bg-[#070b16] border-slate-900/60" 
          : "bg-slate-50 border-slate-200"
      }`}>
        <div className="w-full px-4 md:px-12 lg:px-16 xl:px-24">
          <div className="text-left border-l-4 border-cyan-400 pl-4 mb-8">
            <span className={`text-xs uppercase tracking-widest font-mono font-semibold px-2 py-0.5 rounded border inline-block ${
              isDark 
                ? "text-cyan-400 bg-cyan-950/40 border-cyan-800/30" 
                : "text-[#0073aa] bg-cyan-50 border-cyan-200"
            }`}>
              Regional Network
            </span>
            <h3 className={`text-2xl md:text-3xl font-extrabold tracking-tight mt-2 ${isDark ? "text-white" : "text-slate-900"}`}>
              Our Branch Offices & Regional Centers
            </h3>
            <p className={`text-xs md:text-sm mt-1 max-w-2xl leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Asia Link Services operates dynamic physical branches across major regional hubs to facilitate local verification, document processing, and direct interviews.
            </p>
          </div>

          {!cmsData.branches || cmsData.branches.length === 0 ? (
            <div className={`p-8 rounded-2xl text-center border ${
              isDark ? "bg-slate-900/10 border-slate-800 text-slate-500" : "bg-white border-slate-200 text-slate-500"
            }`}>
              <MapPin className="w-12 h-12 mx-auto mb-3 opacity-40 text-cyan-500" />
              <p className="text-sm font-semibold">Our branch centers directory is currently being updated.</p>
              <p className="text-xs mt-1 text-slate-450">Please check back soon or contact our head office directly for assistance.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {cmsData.branches.map((branch) => (
                <div 
                  key={branch.id} 
                  className={`relative p-6 sm:p-7 rounded-3xl border transition-all duration-350 hover:translate-y-[-4px] flex flex-col justify-between overflow-hidden ${
                    isDark 
                      ? "bg-[#0b1225] border-slate-800/80 hover:border-cyan-500/40 hover:bg-[#0e172e] shadow-xl hover:shadow-cyan-950/25" 
                      : "bg-white border-slate-200/80 hover:border-[#0073aa]/40 hover:bg-slate-50/10 shadow-md hover:shadow-xl"
                  }`}
                >
                  {/* Elegant decorative top-left gradient strip */}
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-cyan-400 via-blue-500 to-indigo-600"></div>

                  <div className="space-y-5 pl-2">
                    {/* Header */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          isDark 
                            ? "bg-cyan-950/80 text-cyan-300 border border-cyan-800/40" 
                            : "bg-cyan-50 text-[#0073aa] border border-cyan-100"
                        }`}>
                          Official Center
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                          <span className="text-[10px] font-semibold text-slate-400">Open Now</span>
                        </div>
                      </div>

                      <h4 className={`text-lg sm:text-xl font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                        {branch.name}
                      </h4>

                      <div className={`flex items-start gap-2.5 text-xs leading-relaxed ${
                        isDark ? "text-slate-300" : "text-slate-600"
                      }`}>
                        <MapPin className="w-4 h-4 text-[#e31e24] shrink-0 mt-0.5" />
                        <span>{branch.address}</span>
                      </div>
                    </div>

                    {/* Contacts Details Grid */}
                    <div className="space-y-3 pt-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                        Connect with Branch
                      </span>

                      <div className="space-y-3">
                        {branch.email && (
                          <a 
                            href={`mailto:${branch.email}`}
                            className={`flex items-center gap-3 text-xs transition-colors hover:underline ${
                              isDark 
                                ? "text-slate-300 hover:text-cyan-400" 
                                : "text-slate-600 hover:text-[#0073aa]"
                            }`}
                          >
                            <Mail className="w-4 h-4 text-cyan-500 shrink-0" />
                            <span className="break-all font-medium">{branch.email}</span>
                          </a>
                        )}

                        {branch.contactNo && (
                          <a 
                            href={`tel:${branch.contactNo}`}
                            className={`flex items-center gap-3 text-xs transition-colors hover:underline ${
                              isDark 
                                ? "text-slate-300 hover:text-emerald-400" 
                                : "text-slate-600 hover:text-emerald-600"
                            }`}
                          >
                            <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span className="break-all font-mono font-semibold">{branch.contactNo}</span>
                          </a>
                        )}

                        {branch.googleMapUrl && (
                          <a 
                            href={branch.googleMapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`flex items-center gap-3 text-xs transition-colors hover:underline ${
                              isDark 
                                ? "text-cyan-400 hover:text-cyan-300" 
                                : "text-[#0073aa] hover:text-[#005177]"
                            }`}
                          >
                            <MapPin className="w-4 h-4 text-red-500 shrink-0" />
                            <span className="font-extrabold underline">View Map Location</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Contact Person Card */}
                  {(branch.contactPersonName || branch.contactPersonPhone) && (
                    <div className={`mt-6 p-4 rounded-2xl flex flex-col sm:flex-row md:flex-col xl:flex-row items-center gap-4 sm:gap-5 md:gap-4 xl:gap-5 border pl-2 ${
                      isDark 
                        ? "bg-slate-950/80 border-slate-900/80 shadow-inner" 
                        : "bg-slate-50 border-slate-200/65 shadow-inner"
                    }`}>
                      {/* Premium Square Photo Frame */}
                      <div className={`w-24 h-24 sm:w-28 sm:h-28 md:w-24 md:h-24 xl:w-28 xl:h-28 rounded-2xl overflow-hidden flex items-center justify-center shrink-0 shadow-lg border-2 ${
                        isDark ? "border-slate-850 bg-slate-900/40" : "border-white bg-slate-100"
                      }`}>
                        {branch.contactPersonPhotoUrl ? (
                          <img 
                            src={branch.contactPersonPhotoUrl} 
                            alt={branch.contactPersonName || "Contact Person"} 
                            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <User className="w-10 h-10 sm:w-14 sm:h-14 md:w-10 md:h-10 xl:w-14 xl:h-14 text-slate-400" />
                        )}
                      </div>

                      {/* Rep Details */}
                      <div className="space-y-1.5 min-w-0 text-center sm:text-left md:text-center xl:text-left w-full sm:w-auto">
                        <span className={`text-[10px] font-mono uppercase tracking-widest font-bold block ${
                          isDark ? "text-cyan-400/80" : "text-[#0073aa]"
                        }`}>
                          Representative
                        </span>

                        {branch.contactPersonName && (
                          <h5 className={`text-base font-black tracking-tight leading-snug break-words ${isDark ? "text-white" : "text-slate-900"}`}>
                            {branch.contactPersonName}
                          </h5>
                        )}

                        {branch.contactPersonPhone && (
                          <a 
                            href={`tel:${branch.contactPersonPhone}`}
                            className={`inline-flex items-center justify-center sm:justify-start md:justify-center xl:justify-start gap-1.5 text-xs font-bold font-mono py-1.5 px-3 rounded-lg border transition-all ${
                              isDark 
                                ? "bg-cyan-950/40 border-cyan-800/30 text-cyan-400 hover:bg-cyan-900/50 hover:text-cyan-300" 
                                : "bg-white border-slate-200 text-[#0073aa] hover:bg-slate-150 hover:text-[#005177]"
                            }`}
                          >
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{branch.contactPersonPhone}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
