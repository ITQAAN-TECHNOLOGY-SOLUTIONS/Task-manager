"use client";

import { useState, useEffect } from "react";
import { 
  User, 
  Bell, 
  Lock, 
  Palette, 
  Globe, 
  Camera,
  Shield,
  Moon,
  Sun,
  Loader2,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useTheme } from "@/components/ThemeProvider";
import { toast } from "react-toastify";

export default function SettingsPage() {
  const { theme, toggleTheme, language, setLanguage, primaryColor, setPrimaryColor, t } = useTheme();
  
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
        const nameParts = json.data.name.split(" ");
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
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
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
      setSaving(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (securityForm.newPassword !== securityForm.confirmPassword) {
      toast.error("Passwords don't match");
      return;
    }
    try {
      setSaving(true);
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
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Loading User Settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
          {language === 'so' ? 'Settings-ka' : 'Settings'}
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Manage your account preferences and security</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main Content Area */}
        <div className="flex-1">
          <Tabs defaultValue="profile" className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-2 shadow-sm border border-slate-100 dark:border-slate-800 w-full lg:w-fit overflow-x-auto">
                <TabsList className="bg-transparent h-auto p-0 gap-2">
                  <TabsTrigger 
                    value="profile" 
                    className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary px-6 py-3 rounded-2xl gap-2 font-black uppercase text-[10px] tracking-widest transition-all"
                  >
                    <User className="w-4 h-4" /> {language === 'so' ? 'Profile-ka' : 'Profile'}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="notifications"
                    className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary px-6 py-3 rounded-2xl gap-2 font-black uppercase text-[10px] tracking-widest transition-all"
                  >
                    <Bell className="w-4 h-4" /> {language === 'so' ? 'Ogeysiisyada' : 'Notifications'}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="security"
                    className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary px-6 py-3 rounded-2xl gap-2 font-black uppercase text-[10px] tracking-widest transition-all"
                  >
                    <Lock className="w-4 h-4" /> {language === 'so' ? 'Security-ga' : 'Security'}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="appearance"
                    className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary px-6 py-3 rounded-2xl gap-2 font-black uppercase text-[10px] tracking-widest transition-all"
                  >
                    <Palette className="w-4 h-4" /> {t("appearance")}
                  </TabsTrigger>
                </TabsList>
            </div>

            {/* Profile Tab */}
            <TabsContent value="profile" className="space-y-6 mt-0">
              <Card className="p-8 border-none shadow-2xl shadow-slate-200/50 dark:shadow-none bg-white dark:bg-slate-900 rounded-[2.5rem]">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-8 tracking-tight">Personal Information</h3>
                
                <form onSubmit={handleProfileUpdate} className="flex flex-col md:flex-row gap-10 items-start">
                  <div className="flex flex-col items-center gap-4">
                    <div className="relative group cursor-pointer">
                      <Avatar className="w-32 h-32 border-4 border-slate-50 dark:border-slate-800 shadow-xl">
                        <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${userData?.name}`} />
                        <AvatarFallback className="bg-primary text-white text-3xl font-black">{userData?.name?.[0]}</AvatarFallback>
                      </Avatar>
                      <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                         <Camera className="w-8 h-8 text-white" />
                      </div>
                    </div>
                    <Button type="button" variant="outline" className="rounded-2xl border-slate-200 dark:border-slate-800 font-bold text-xs uppercase tracking-widest px-6 h-12">Change Photo</Button>
                  </div>

                  <div className="flex-1 space-y-6 w-full">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">First Name</label>
                        <Input 
                          value={profileForm.firstName} 
                          onChange={(e) => setProfileForm({...profileForm, firstName: e.target.value})}
                          className="bg-slate-50 dark:bg-slate-800/50 border-none rounded-2xl h-14 font-medium px-5 focus-visible:ring-2 focus-visible:ring-primary/50" 
                        />
                      </div>
                      <div className="space-y-2">
                         <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Last Name</label>
                         <Input 
                           value={profileForm.lastName} 
                           onChange={(e) => setProfileForm({...profileForm, lastName: e.target.value})}
                           className="bg-slate-50 dark:bg-slate-800/50 border-none rounded-2xl h-14 font-medium px-5 focus-visible:ring-2 focus-visible:ring-primary/50" 
                         />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Email Address</label>
                        <Input 
                          value={profileForm.email} 
                          onChange={(e) => setProfileForm({...profileForm, email: e.target.value})}
                          type="email" 
                          className="bg-slate-50 dark:bg-slate-800/50 border-none rounded-2xl h-14 font-medium px-5 focus-visible:ring-2 focus-visible:ring-primary/50" 
                        />
                      </div>
                       <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Phone Number</label>
                        <Input 
                          value={profileForm.phoneNumber} 
                          onChange={(e) => setProfileForm({...profileForm, phoneNumber: e.target.value})}
                          type="tel" 
                          placeholder="+1 (555) 000-0000"
                          className="bg-slate-50 dark:bg-slate-800/50 border-none rounded-2xl h-14 font-medium px-5 focus-visible:ring-2 focus-visible:ring-primary/50" 
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Bio / About</label>
                        <textarea 
                          value={profileForm.bio}
                          onChange={(e) => setProfileForm({...profileForm, bio: e.target.value})}
                          className="w-full min-h-[120px] p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border-none resize-none text-sm font-medium outline-none focus:ring-2 focus:ring-primary/50 transition-all dark:text-slate-200"
                          placeholder="Tell us about yourself..."
                        />
                    </div>
                    
                    <div className="pt-6 flex justify-end">
                       <Button 
                         type="submit" 
                         disabled={saving}
                         className="bg-primary hover:bg-primary/90 text-white rounded-2xl px-12 h-14 font-black shadow-xl shadow-primary/20 transition-all active:scale-95 disabled:opacity-50"
                       >
                         {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : (language === 'so' ? 'Keydi Isbeddelada' : 'Save Changes')}
                       </Button>
                    </div>
                  </div>
                </form>
              </Card>
            </TabsContent>

            {/* Notifications Tab */}
            <TabsContent value="notifications" className="space-y-6 mt-0">
               <Card className="p-8 border-none shadow-2xl shadow-slate-200/50 dark:shadow-none bg-white dark:bg-slate-900 rounded-[3rem]">
                  <h3 className="text-xl font-black text-slate-900 dark:text-white mb-8 tracking-tight">Notification Settings</h3>
                  
                  <div className="space-y-10">
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                           <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Email Notifications</h4>
                           <Badge variant="secondary" className="bg-primary/5 text-primary rounded-lg px-3 border-none">Active</Badge>
                        </div>
                        
                        <div className="space-y-6 divide-y divide-slate-100 dark:divide-slate-800">
                           {[
                            { title: "Task Updates", desc: "Receive updates when a task status changes", checked: true },
                            { title: "Project Deadlines", desc: "Get notified 24 hours before a project deadline", checked: true },
                            { title: "Team Comments", desc: "When someone mentions you in a comment", checked: true },
                            { title: "System Announcements", desc: "Major updates and feature releases", checked: false },
                          ].map((item, i) => (
                            <div key={i} className={`flex items-center justify-between ${i !== 0 ? 'pt-6' : ''}`}>
                               <div>
                                  <p className="font-bold text-slate-900 dark:text-white">{item.title}</p>
                                  <p className="text-xs text-slate-500 font-medium">{item.desc}</p>
                               </div>
                               <Checkbox defaultChecked={item.checked} className="w-6 h-6 rounded-lg data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
                            </div>
                          ))}
                        </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/30 p-8 rounded-[2rem] flex items-center justify-between gap-6 border border-slate-100 dark:border-slate-800">
                       <div className="flex items-center gap-4">
                          <div className="p-4 bg-primary/10 rounded-2xl text-primary">
                             <AlertCircle className="w-6 h-6" />
                          </div>
                          <div>
                             <p className="font-black text-slate-900 dark:text-white">In-App Notifications</p>
                             <p className="text-xs text-slate-500 font-medium leading-relaxed">Manage how you see alerts inside the platform dashboard. Check the bell icon at the top for current activity.</p>
                          </div>
                       </div>
                    </div>
                  </div>
               </Card>
            </TabsContent>

             {/* Security Tab */}
             <TabsContent value="security" className="space-y-6 mt-0">
               <Card className="p-8 border-none shadow-2xl shadow-slate-200/50 dark:shadow-none bg-white dark:bg-slate-900 rounded-[2.5rem]">
                  <div className="flex items-center gap-5 mb-10">
                     <div className="p-4 bg-emerald-500/10 rounded-3xl">
                        <Shield className="w-8 h-8 text-emerald-500" />
                     </div>
                     <div>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Security & Secrets</h3>
                        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Keep your account safe and manage your access secrets</p>
                     </div>
                  </div>

                  <form onSubmit={handlePasswordUpdate} className="space-y-8 max-w-2xl">
                    <div className="space-y-6">
                       <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Current Password</label>
                          <Input 
                            type="password" 
                            required
                            value={securityForm.currentPassword}
                            onChange={(e) => setSecurityForm({...securityForm, currentPassword: e.target.value})}
                            className="bg-slate-50 dark:bg-slate-800/50 border-none rounded-2xl h-14 font-medium px-5" 
                            placeholder="••••••••"
                          />
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div className="space-y-2">
                           <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">New Password</label>
                           <Input 
                             type="password" 
                             required
                             value={securityForm.newPassword}
                             onChange={(e) => setSecurityForm({...securityForm, newPassword: e.target.value})}
                             className="bg-slate-50 dark:bg-slate-800/50 border-none rounded-2xl h-14 font-medium px-5" 
                             placeholder="New password"
                           />
                         </div>
                         <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Confirm New Password</label>
                            <Input 
                              type="password" 
                              required
                              value={securityForm.confirmPassword}
                              onChange={(e) => setSecurityForm({...securityForm, confirmPassword: e.target.value})}
                              className="bg-slate-50 dark:bg-slate-800/50 border-none rounded-2xl h-14 font-medium px-5" 
                              placeholder="Confirm password"
                            />
                         </div>
                       </div>
                    </div>

                    <div className="p-6 bg-amber-50 dark:bg-amber-500/5 rounded-[2rem] border border-amber-100 dark:border-amber-500/10 flex items-start gap-4">
                       <div className="mt-1">
                          <CheckCircle2 className="w-5 h-5 text-amber-600" />
                       </div>
                       <p className="text-sm text-amber-800 dark:text-amber-200/80 font-medium">Ensure your new password contains at least 8 characters, including symbols and numbers for maximum security.</p>
                    </div>

                    <div className="pt-4">
                       <Button 
                         type="submit" 
                         disabled={saving}
                         className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl px-10 h-14 font-black shadow-xl shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50"
                       >
                         {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : (language === 'so' ? 'Cusbooneysii Sirta' : 'Update Password')}
                       </Button>
                    </div>
                  </form>
               </Card>
            </TabsContent>

             {/* Appearance Tab */}
             <TabsContent value="appearance" className="space-y-6 mt-0">
               <Card className="p-8 border-none shadow-2xl shadow-slate-200/50 dark:shadow-none bg-white dark:bg-slate-900 rounded-[3rem]">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="p-4 bg-primary/10 rounded-2xl">
                      <Palette className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-black text-2xl text-slate-900 dark:text-white tracking-tight">{t("appearance")} & Feel</h3>
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Customize your workspace experience</p>
                    </div>
                  </div>
                  
                  {/* Mode Selection */}
                  <div className="space-y-6 mb-12">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                       <Sun className="w-4 h-4 text-primary" /> System Theme Mode
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div 
                          onClick={() => theme === 'dark' && toggleTheme()}
                          className={`group cursor-pointer rounded-[2.5rem] border-4 p-8 transition-all duration-300 ${theme === 'light' ? 'border-primary bg-primary/5 shadow-xl shadow-primary/10 scale-[1.02]' : 'border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'}`}
                        >
                           <div className="flex justify-between items-start mb-6">
                               <div className={`p-4 rounded-3xl shadow-sm transition-colors ${theme === 'light' ? 'bg-white text-primary' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                                  <Sun className="w-8 h-8" />
                                </div>
                                {theme === 'light' && <div className="w-6 h-6 bg-primary rounded-full shadow-lg shadow-primary/50" />}
                           </div>
                           <p className={`text-xl font-black tracking-tighter ${theme === 'light' ? 'text-primary' : 'text-slate-900 dark:text-white'}`}>Light Mode</p>
                           <p className="text-sm text-slate-500 mt-1 font-medium italic">Standard bright vision</p>
                        </div>

                        <div 
                          onClick={() => theme === 'light' && toggleTheme()}
                          className={`group cursor-pointer rounded-[2.5rem] border-4 p-8 transition-all duration-300 ${theme === 'dark' ? 'border-primary bg-primary/5 shadow-xl shadow-primary/10 scale-[1.02]' : 'border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'}`}
                        >
                           <div className="flex justify-between items-start mb-6">
                               <div className={`p-4 rounded-3xl shadow-sm transition-colors ${theme === 'dark' ? 'bg-slate-800 text-primary' : 'bg-slate-100 text-slate-400'}`}>
                                  <Moon className="w-8 h-8" />
                               </div>
                               {theme === 'dark' && <div className="w-6 h-6 bg-primary rounded-full shadow-lg shadow-primary/50" />}
                           </div>
                           <p className={`text-xl font-black tracking-tighter ${theme === 'dark' ? 'text-primary' : 'text-slate-900 dark:text-white'}`}>Dark Mode</p>
                           <p className="text-sm text-slate-500 mt-1 font-medium italic">Low light focus</p>
                        </div>
                    </div>
                  </div>

                  {/* Primary Color Customization */}
                  <div className="space-y-6 mb-12">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center justify-between">
                       <span className="flex items-center gap-2">Primary Accent Color Palette</span>
                       <span className="text-tiny bg-primary/10 text-primary px-2 py-0.5 rounded-full">Pro Choice</span>
                    </h4>
                    <div className="flex flex-wrap gap-4">
                       {[
                         { name: 'Orange', value: '#f97316' },
                         { name: 'Blue', value: '#3b82f6' },
                         { name: 'Emerald', value: '#10b981' },
                         { name: 'Violet', value: '#8b5cf6' },
                         { name: 'Rose', value: '#f43f5e' },
                         { name: 'Indigo', value: '#6366f1' },
                         { name: 'Teal', value: '#14b8a6' },
                       ].map((color) => (
                         <button
                           key={color.value}
                           onClick={() => setPrimaryColor(color.value)}
                           className={`w-14 h-14 rounded-3xl border-4 transition-all hover:rotate-6 hover:scale-110 active:scale-90 ${primaryColor === color.value ? 'border-primary ring-4 ring-primary/20 scale-110' : 'border-white dark:border-slate-800'}`}
                           style={{ backgroundColor: color.value }}
                           title={color.name}
                         />
                       ))}
                       <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-800/50 px-6 rounded-3xl border border-slate-100 dark:border-slate-800 h-14 min-w-[180px]">
                          <input 
                            type="color" 
                            value={primaryColor}
                            onChange={(e) => setPrimaryColor(e.target.value)}
                            className="w-8 h-8 rounded-xl cursor-pointer bg-transparent border-none appearance-none [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-xl [&::-webkit-color-swatch]:border-none"
                          />
                          <input 
                            type="text" 
                            value={primaryColor}
                            onChange={(e) => setPrimaryColor(e.target.value)}
                            className="bg-transparent text-xs font-black uppercase w-20 outline-none text-slate-600 dark:text-slate-300 tracking-widest"
                            placeholder="#HEX"
                          />
                       </div>
                    </div>
                  </div>

                  {/* Language Selection */}
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                       <Globe className="w-4 h-4 text-primary" /> System Interface Language
                    </h4>
                    <div className="flex flex-wrap gap-6">
                       <Button 
                         variant={language === 'en' ? 'default' : 'outline'} 
                         onClick={() => setLanguage('en')}
                         className={`h-16 px-10 rounded-2xl gap-3 font-black text-sm transition-all shadow-lg ${language === 'en' ? 'bg-primary text-white shadow-primary/30 scale-[1.02]' : 'border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50'}`}
                       >
                          🇬🇧 English (International)
                       </Button>
                       <Button 
                         variant={language === 'so' ? 'default' : 'outline'} 
                         onClick={() => setLanguage('so')}
                         className={`h-16 px-10 rounded-2xl gap-3 font-black text-sm transition-all shadow-lg ${language === 'so' ? 'bg-primary text-white shadow-primary/30 scale-[1.02]' : 'border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50'}`}
                       >
                          🇸🇴 Somali (Luqadda Hooyo)
                       </Button>
                    </div>
                  </div>
               </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
