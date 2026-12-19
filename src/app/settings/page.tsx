"use client";

import { useState, useEffect } from "react";
import { 
  User, 
  Bell, 
  Lock, 
  Palette, 
  Globe, 
  Camera,
  Moon,
  Sun,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Mail,
  Phone,
  FileText,
  Check,
  Sparkles,
  ShieldCheck,
  KeyRound,
  ChevronRight,
  Sliders
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useTheme } from "@/components/ThemeProvider";
import { toast } from "react-toastify";

export default function SettingsPage() {
  const { theme, toggleTheme, language, setLanguage, primaryColor, setPrimaryColor, t } = useTheme();
  
  const [activeTab, setActiveTab] = useState<"profile" | "security" | "notifications" | "appearance">("profile");
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSecurity, setSavingSecurity] = useState(false);

  // Password visibility states
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Profile Form State
  const [profileForm, setProfileForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    bio: ""
  });

  // Security Form State
  const [securityForm, setSecurityForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  // Notification Preferences State
  const [notifications, setNotifications] = useState({
    taskUpdates: true,
    projectDeadlines: true,
    teamComments: true,
    systemAnnouncements: false,
  });

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/user/me");
      const json = await res.json();
      if (json.data) {
        setUserData(json.data);
        const nameParts = (json.data.name || "").split(" ");
        setProfileForm({
          firstName: nameParts[0] || "",
          lastName: nameParts.slice(1).join(" ") || "",
          email: json.data.email || "",
          phoneNumber: json.data.phoneNumber || "",
          bio: json.data.bio || ""
        });
      }
    } catch (error) {
      console.error("Failed to fetch user data", error);
      toast.error(language === 'so' ? "Waqti lagu soo rogi waayay xogta" : "Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${profileForm.firstName} ${profileForm.lastName}`.trim(),
          email: profileForm.email,
          phoneNumber: profileForm.phoneNumber,
          bio: profileForm.bio
        })
      });
      const json = await res.json();
      if (res.ok) {
        toast.success(language === 'so' ? "Profile-ka waa la cusbooneysiiyay" : "Profile updated successfully");
        setUserData(json.data);
      } else {
        toast.error(json.error || "Failed to update profile");
      }
    } catch (error) {
      toast.error("Something went wrong");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (securityForm.newPassword !== securityForm.confirmPassword) {
      toast.error(language === 'so' ? "Siraha isma laha" : "Passwords do not match");
      return;
    }
    try {
      setSavingSecurity(true);
      const res = await fetch("/api/user/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: securityForm.currentPassword,
          newPassword: securityForm.newPassword
        })
      });
      const json = await res.json();
      if (res.ok) {
        toast.success(language === 'so' ? "Sirta waa la baddalay" : "Password changed successfully");
        setSecurityForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      } else {
        toast.error(json.error || "Failed to change password");
      }
    } catch (error) {
      toast.error("Something went wrong");
    } finally {
      setSavingSecurity(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[65vh] flex flex-col items-center justify-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
          <Loader2 className="w-7 h-7 text-emerald-700 dark:text-emerald-400 animate-spin" />
        </div>
        <p className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-xs">
          {language === 'so' ? 'Soo rogeysa Settings-ka...' : 'Loading Settings...'}
        </p>
      </div>
    );
  }

  const userFullName = `${profileForm.firstName} ${profileForm.lastName}`.trim() || userData?.name || "User";
  const userRole = ((userData?.role || "Member") as string).replaceAll("_", " ");

  const navTabs = [
    { id: "profile" as const, label: language === 'so' ? 'Profile-ka' : 'Profile', sub: 'Personal information', icon: User },
    { id: "security" as const, label: language === 'so' ? 'Security-ga' : 'Security', sub: 'Password & credentials', icon: Lock },
    { id: "notifications" as const, label: language === 'so' ? 'Ogeysiisyada' : 'Notifications', sub: 'Alerts & emails', icon: Bell },
    { id: "appearance" as const, label: t("appearance"), sub: 'Theme & language', icon: Palette },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      
      {/* 1. Header Title Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {language === 'so' ? 'Settings-ka' : 'Account Settings'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
            {language === 'so' ? 'Maamul xogtaada, amniga, ogeysiisyada iyo muuqaalka dashboard-ka' : 'Manage your profile, security credentials, notifications and theme preferences'}
          </p>
        </div>
      </div>

      {/* 2. Top User Profile Card (Clean standalone banner) */}
      <div className="relative overflow-hidden rounded-3xl bg-brand-deep p-6 sm:p-7 text-white shadow-xl border border-emerald-900">
        <div className="absolute right-0 top-0 -mr-10 -mt-10 h-48 w-48 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative group">
              <Avatar className="h-16 w-16 sm:h-20 sm:w-20 border-2 border-white/20 shadow-lg rounded-2xl">
                <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${userFullName}`} />
                <AvatarFallback className="bg-emerald-600 text-white text-xl font-bold rounded-2xl">
                  {userFullName.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <button 
                type="button" 
                title={language === 'so' ? 'Baddal sawirka' : 'Change Avatar'}
                className="absolute -bottom-1 -right-1 p-1.5 bg-emerald-500 text-white rounded-xl shadow hover:bg-emerald-400 transition-transform active:scale-95"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">{userFullName}</h2>
                <Badge className="bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 uppercase text-[9px] font-bold px-2.5 py-0.5 rounded-full">
                  {userRole}
                </Badge>
              </div>
              <p className="text-emerald-100/70 text-xs sm:text-sm font-medium">{profileForm.email || userData?.email}</p>
              <div className="flex items-center gap-1.5 pt-0.5 text-xs text-emerald-200/70 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>{language === 'so' ? 'Akoon Xaqiijisan' : 'Verified Account'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/10 self-end sm:self-auto">
            <Sliders className="w-4 h-4 text-emerald-300" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              {language === 'so' ? 'Qeybaha' : 'Preferences'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Main Grid Layout (Sidebar Navigation + Active Tab Form) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Sidebar Navigation Card */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl p-3 shadow-md shadow-slate-200/40 dark:shadow-none space-y-1">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all text-left ${
                    isActive
                      ? "bg-brand-deep text-white shadow-md shadow-emerald-950/20 dark:bg-emerald-600"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className={`p-2 rounded-xl transition-colors ${isActive ? "bg-white/15 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="leading-tight truncate">{tab.label}</p>
                    <p className={`text-[10px] lowercase font-normal truncate opacity-70 ${isActive ? "text-emerald-100" : "text-slate-400"}`}>
                      {tab.sub}
                    </p>
                  </div>
                  <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${isActive ? "translate-x-0.5 text-white" : "opacity-30"}`} />
                </button>
              );
            })}
          </Card>
        </aside>

        {/* Right Main Content Form Panel */}
        <main className="lg:col-span-8 xl:col-span-9 min-w-0">
          
          {/* PROFILE FORM */}
          {activeTab === "profile" && (
            <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/30 dark:shadow-none">
              <div className="flex items-center gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="p-3 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-2xl">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {language === 'so' ? 'Xogta Profile-ka' : 'Personal Information'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {language === 'so' ? 'Cusbooneysii magacaaga, email-kaaga iyo bio-gaaga' : 'Update your personal details and contact preferences'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleProfileUpdate} className="pt-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-emerald-600" />
                      {language === 'so' ? 'Magaca Koowaad' : 'First Name'}
                    </label>
                    <Input 
                      value={profileForm.firstName} 
                      onChange={(e) => setProfileForm({...profileForm, firstName: e.target.value})}
                      className="bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 rounded-2xl h-11 font-medium px-4 focus-visible:ring-2 focus-visible:ring-emerald-600" 
                      placeholder="e.g. John"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-emerald-600" />
                      {language === 'so' ? 'Magaca Labaad' : 'Last Name'}
                    </label>
                    <Input 
                      value={profileForm.lastName} 
                      onChange={(e) => setProfileForm({...profileForm, lastName: e.target.value})}
                      className="bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 rounded-2xl h-11 font-medium px-4 focus-visible:ring-2 focus-visible:ring-emerald-600" 
                      placeholder="e.g. Doe"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-emerald-600" />
                      {language === 'so' ? 'Email Address' : 'Email Address'}
                    </label>
                    <Input 
                      value={profileForm.email} 
                      onChange={(e) => setProfileForm({...profileForm, email: e.target.value})}
                      type="email" 
                      className="bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 rounded-2xl h-11 font-medium px-4 focus-visible:ring-2 focus-visible:ring-emerald-600" 
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      {language === 'so' ? 'Nambarka Telefoonka' : 'Phone Number'}
                    </label>
                    <Input 
                      value={profileForm.phoneNumber} 
                      onChange={(e) => setProfileForm({...profileForm, phoneNumber: e.target.value})}
                      type="tel" 
                      placeholder="+252 61 XXX XXXX"
                      className="bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 rounded-2xl h-11 font-medium px-4 focus-visible:ring-2 focus-visible:ring-emerald-600" 
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-emerald-600" />
                    {language === 'so' ? 'Fariin Kooban (Bio)' : 'Bio / About You'}
                  </label>
                  <textarea 
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm({...profileForm, bio: e.target.value})}
                    className="w-full min-h-[100px] p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-600 transition-all dark:text-slate-200 resize-y"
                    placeholder={language === 'so' ? 'Wax ka sheeg shaqadaada ama naftaada...' : 'Tell us briefly about your role or background...'}
                  />
                </div>

                <div className="pt-3 flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={savingProfile}
                    className="bg-brand-deep hover:bg-[#0e3024] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white rounded-2xl px-7 h-11 font-bold text-xs uppercase tracking-wider shadow-lg shadow-emerald-950/20 active:scale-95 transition-all gap-2 disabled:opacity-50"
                  >
                    {savingProfile ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        {language === 'so' ? 'Keydi Isbeddellada' : 'Save Changes'}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* SECURITY FORM */}
          {activeTab === "security" && (
            <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/30 dark:shadow-none">
              <div className="flex items-center gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="p-3 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-2xl">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {language === 'so' ? 'Amniga & Passwords-ka' : 'Security & Credentials'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {language === 'so' ? 'Baddal password-kaaga si aad akoonkaaga u ilaalisid' : 'Change your account password and safeguard your login credentials'}
                  </p>
                </div>
              </div>

              <form onSubmit={handlePasswordUpdate} className="pt-6 space-y-5 max-w-2xl">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                    {language === 'so' ? 'Sirta Hada (Current Password)' : 'Current Password'}
                  </label>
                  <div className="relative">
                    <Input 
                      type={showCurrentPassword ? "text" : "password"} 
                      required
                      value={securityForm.currentPassword}
                      onChange={(e) => setSecurityForm({...securityForm, currentPassword: e.target.value})}
                      className="bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 rounded-2xl h-11 font-medium px-4 pr-12 focus-visible:ring-2 focus-visible:ring-emerald-600" 
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      {language === 'so' ? 'Sirta Mpada ah' : 'New Password'}
                    </label>
                    <div className="relative">
                      <Input 
                        type={showNewPassword ? "text" : "password"} 
                        required
                        value={securityForm.newPassword}
                        onChange={(e) => setSecurityForm({...securityForm, newPassword: e.target.value})}
                        className="bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 rounded-2xl h-11 font-medium px-4 pr-12 focus-visible:ring-2 focus-visible:ring-emerald-600" 
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      {language === 'so' ? 'Xaqiiji Sirta Mpada ah' : 'Confirm New Password'}
                    </label>
                    <div className="relative">
                      <Input 
                        type={showConfirmPassword ? "text" : "password"} 
                        required
                        value={securityForm.confirmPassword}
                        onChange={(e) => setSecurityForm({...securityForm, confirmPassword: e.target.value})}
                        className="bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 rounded-2xl h-11 font-medium px-4 pr-12 focus-visible:ring-2 focus-visible:ring-emerald-600" 
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 rounded-2xl flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-emerald-900 dark:text-emerald-200 font-medium leading-relaxed">
                    {language === 'so' 
                      ? 'Hubi in password-kaaga cusub uu ka kooban yahay ugu yaraan 8 xaraf oo isugu jira xarfo waaweyn, kuwo yar yar iyo tirooyin.' 
                      : 'Make sure your new password is at least 8 characters long, including uppercase letters, numbers, and symbols for maximum security.'}
                  </p>
                </div>

                <div className="pt-2 flex justify-start">
                  <Button 
                    type="submit" 
                    disabled={savingSecurity}
                    className="bg-brand-deep hover:bg-[#0e3024] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white rounded-2xl px-7 h-11 font-bold text-xs uppercase tracking-wider shadow-lg shadow-emerald-950/20 active:scale-95 transition-all gap-2 disabled:opacity-50"
                  >
                    {savingSecurity ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        {language === 'so' ? 'Cusbooneysii Sirta' : 'Update Password'}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* NOTIFICATIONS FORM */}
          {activeTab === "notifications" && (
            <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/30 dark:shadow-none">
              <div className="flex items-center gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="p-3 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-2xl">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {language === 'so' ? 'Habaynta Ogeysiisyada' : 'Notification Preferences'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {language === 'so' ? 'Dooro sida iyo marka aad rabto in ogeysiisyo lagaa soo gaarsiiyo' : 'Configure how and when you receive system alerts and email updates'}
                  </p>
                </div>
              </div>

              <div className="pt-6 space-y-6">
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {language === 'so' ? 'Ogeysiisyada Email-ka' : 'Email Notifications'}
                  </h4>

                  <div className="space-y-2.5">
                    {[
                      { key: "taskUpdates", title: language === 'so' ? "Isbeddelada Shaqooyinka" : "Task Updates", desc: language === 'so' ? "Ogeysiis marka shaqo status-keeda ama qofka la siiyay isbaddalo" : "Receive updates when a task status or assignment changes" },
                      { key: "projectDeadlines", title: language === 'so' ? "Waqtiga Mashaariicda (Deadlines)" : "Project Deadlines", desc: language === 'so' ? "Ogeysiis 24 saac ka hor waqtiga mashruucu ku dhacayo" : "Get notified 24 hours before a project deadline expires" },
                      { key: "teamComments", title: language === 'so' ? "Aragtiyada Kooxda (Comments)" : "Team Mentions & Comments", desc: language === 'so' ? "Marka qof uu kugu xuso fariin ama comment" : "When someone mentions you in a task or project comment" },
                      { key: "systemAnnouncements", title: language === 'so' ? "Waqtiyada System-ka" : "System Announcements", desc: language === 'so' ? "Wararkii ugu dambeeyay iyo cusbooneysiinta system-ka" : "Major system updates, new features, and maintenance" },
                    ].map((item) => (
                      <div 
                        key={item.key} 
                        className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 hover:border-slate-200 transition-colors"
                      >
                        <div className="space-y-0.5">
                          <p className="font-bold text-sm text-slate-900 dark:text-white">{item.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{item.desc}</p>
                        </div>
                        <Checkbox 
                          checked={notifications[item.key as keyof typeof notifications]} 
                          onCheckedChange={(checked) => setNotifications({...notifications, [item.key]: !!checked})}
                          className="w-5 h-5 rounded-lg data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600" 
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/50 flex items-center gap-3.5">
                  <div className="p-2.5 bg-emerald-600 text-white rounded-xl shrink-0">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                      {language === 'so' ? 'Ogeysiisyada Gudaha System-ka' : 'In-App Live Notifications'}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                      {language === 'so' 
                        ? 'Ogeysiisyada tooska ah waxay ka muuqanayaan astaanta Gambaleelka (Bell icon) ee dhanka kore ee header-ka.' 
                        : 'Real-time bell alerts in the top navigation header remain enabled by default.'}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* APPEARANCE FORM */}
          {activeTab === "appearance" && (
            <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/30 dark:shadow-none space-y-6">
              <div className="flex items-center gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="p-3 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-2xl">
                  <Palette className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {t("appearance")} & Theme
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {language === 'so' ? 'Habeey qaabka muuqaalka dashboard-kaaga' : 'Customize display mode, accent colors, and interface language'}
                  </p>
                </div>
              </div>

              {/* Theme Mode Selector */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-emerald-600" />
                  {language === 'so' ? 'Muuqaalka System-ka (Theme)' : 'System Theme Mode'}
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div 
                    onClick={() => theme === 'dark' && toggleTheme()}
                    className={`cursor-pointer rounded-2xl border-2 p-4 transition-all flex items-center justify-between ${
                      theme === 'light' 
                        ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-md ring-2 ring-emerald-600/20' 
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-xl ${theme === 'light' ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                        <Sun className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white">
                          {language === 'so' ? 'Muuqaal Cad' : 'Light Mode'}
                        </p>
                        <p className="text-xs text-slate-500 font-medium">Standard bright theme</p>
                      </div>
                    </div>
                    {theme === 'light' && <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-white"><Check className="w-3 h-3" /></div>}
                  </div>

                  <div 
                    onClick={() => theme === 'light' && toggleTheme()}
                    className={`cursor-pointer rounded-2xl border-2 p-4 transition-all flex items-center justify-between ${
                      theme === 'dark' 
                        ? 'border-emerald-600 bg-emerald-950/30 shadow-md ring-2 ring-emerald-600/20' 
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-xl ${theme === 'dark' ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                        <Moon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white">
                          {language === 'so' ? 'Muuqaal Madow' : 'Dark Mode'}
                        </p>
                        <p className="text-xs text-slate-500 font-medium">Low light focus theme</p>
                      </div>
                    </div>
                    {theme === 'dark' && <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-white"><Check className="w-3 h-3" /></div>}
                  </div>
                </div>
              </div>

              {/* Accent Colors */}
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    {language === 'so' ? 'Midabka Koowaad (Primary Accent)' : 'Primary Accent Palette'}
                  </span>
                </h4>
                
                <div className="flex flex-wrap items-center gap-3">
                  {[
                    { name: 'Forest', value: '#123c2d' },
                    { name: 'Emerald', value: '#10b981' },
                    { name: 'Orange', value: '#f97316' },
                    { name: 'Blue', value: '#3b82f6' },
                    { name: 'Violet', value: '#8b5cf6' },
                    { name: 'Rose', value: '#f43f5e' },
                    { name: 'Indigo', value: '#6366f1' },
                    { name: 'Teal', value: '#14b8a6' },
                  ].map((color) => (
                    <button
                      key={color.value}
                      onClick={() => setPrimaryColor(color.value)}
                      className={`w-9 h-9 rounded-xl border-2 transition-all hover:scale-110 active:scale-95 flex items-center justify-center ${
                        primaryColor === color.value ? 'border-slate-900 dark:border-white ring-2 ring-emerald-600/40 scale-105' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color.value }}
                      title={color.name}
                    >
                      {primaryColor === color.value && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                    </button>
                  ))}

                  <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 px-3 rounded-xl border border-slate-200 dark:border-slate-700/60 h-9">
                    <input 
                      type="color" 
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-5 h-5 rounded-md cursor-pointer bg-transparent border-none appearance-none [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-md [&::-webkit-color-swatch]:border-none"
                    />
                    <input 
                      type="text" 
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="bg-transparent text-xs font-bold uppercase w-16 outline-none text-slate-700 dark:text-slate-300"
                      placeholder="#HEX"
                    />
                  </div>
                </div>
              </div>

              {/* Language Selection */}
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-emerald-600" />
                  {language === 'so' ? 'Luqadda System-ka' : 'Interface Language'}
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Button 
                    variant="outline"
                    onClick={() => setLanguage('en')}
                    className={`h-12 px-5 rounded-2xl justify-between font-bold text-xs uppercase tracking-wider transition-all ${
                      language === 'en' 
                        ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-100 ring-2 ring-emerald-600/20' 
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="flex items-center gap-2">🇬🇧 English</span>
                    {language === 'en' && <Check className="w-4 h-4 text-emerald-600" />}
                  </Button>

                  <Button 
                    variant="outline"
                    onClick={() => setLanguage('so')}
                    className={`h-12 px-5 rounded-2xl justify-between font-bold text-xs uppercase tracking-wider transition-all ${
                      language === 'so' 
                        ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-100 ring-2 ring-emerald-600/20' 
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="flex items-center gap-2">🇸🇴 Somali (Luqadda Hooyo)</span>
                    {language === 'so' && <Check className="w-4 h-4 text-emerald-600" />}
                  </Button>
                </div>
              </div>
            </Card>
          )}

        </main>
      </div>
    </div>
  );
}
