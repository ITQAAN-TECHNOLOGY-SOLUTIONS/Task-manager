"use client";

import { useState } from "react";
import { 
  User, 
  Bell, 
  Lock, 
  Palette, 
  Globe, 
  LogOut, 
  Camera,
  Mail,
  Smartphone,
  Shield,
  Moon,
  Sun
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useTheme } from "@/components/ThemeProvider";

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Manage your account preferences and system settings</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main Content Area */}
        <div className="flex-1">
          <Tabs defaultValue="profile" className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-2 shadow-sm border border-slate-100 dark:border-slate-800 w-full lg:w-fit overflow-x-auto">
                <TabsList className="bg-transparent h-auto p-0 gap-2">
                  <TabsTrigger 
                    value="profile" 
                    className="data-[state=active]:bg-orange-50 data-[state=active]:text-orange-600 dark:data-[state=active]:bg-orange-900/20 dark:data-[state=active]:text-orange-400 px-4 py-2.5 rounded-xl gap-2 font-medium"
                  >
                    <User className="w-4 h-4" /> Profile
                  </TabsTrigger>
                  <TabsTrigger 
                    value="notifications"
                    className="data-[state=active]:bg-blue-50 data-[state=active]:text-blue-600 dark:data-[state=active]:bg-blue-900/20 dark:data-[state=active]:text-blue-400 px-4 py-2.5 rounded-xl gap-2 font-medium"
                  >
                    <Bell className="w-4 h-4" /> Notifications
                  </TabsTrigger>
                  <TabsTrigger 
                    value="security"
                    className="data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-600 dark:data-[state=active]:bg-emerald-900/20 dark:data-[state=active]:text-emerald-400 px-4 py-2.5 rounded-xl gap-2 font-medium"
                  >
                    <Lock className="w-4 h-4" /> Security
                  </TabsTrigger>
                  <TabsTrigger 
                    value="appearance"
                    className="data-[state=active]:bg-purple-50 data-[state=active]:text-purple-600 dark:data-[state=active]:bg-purple-900/20 dark:data-[state=active]:text-purple-400 px-4 py-2.5 rounded-xl gap-2 font-medium"
                  >
                    <Palette className="w-4 h-4" /> Appearance
                  </TabsTrigger>
                </TabsList>
            </div>

            {/* Profile Tab */}
            <TabsContent value="profile" className="space-y-6 mt-0">
              <Card className="p-6 border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Personal Information</h3>
                
                <div className="flex flex-col md:flex-row gap-8 items-start">
                  <div className="flex flex-col items-center gap-4">
                    <div className="relative group cursor-pointer">
                      <Avatar className="w-28 h-28 border-4 border-slate-50 dark:border-slate-800">
                        <AvatarImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=Riska" />
                        <AvatarFallback>RN</AvatarFallback>
                      </Avatar>
                      <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                         <Camera className="w-8 h-8 text-white" />
                      </div>
                    </div>
                    <Button variant="outline" className="rounded-xl border-slate-200 dark:border-slate-700">Change Photo</Button>
                  </div>

                  <div className="flex-1 space-y-4 w-full">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">First Name</label>
                        <Input defaultValue="Riska" className="bg-slate-50 dark:bg-slate-800 border-none rounded-xl" />
                      </div>
                      <div className="space-y-2">
                         <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Last Name</label>
                         <Input defaultValue="Nopiyanti" className="bg-slate-50 dark:bg-slate-800 border-none rounded-xl" />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Email Address</label>
                        <Input defaultValue="riska.n@example.com" type="email" className="bg-slate-50 dark:bg-slate-800 border-none rounded-xl" />
                      </div>
                       <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Phone Number</label>
                        <Input defaultValue="+1 (555) 000-0000" type="tel" className="bg-slate-50 dark:bg-slate-800 border-none rounded-xl" />
                      </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Bio</label>
                        <textarea 
                          className="w-full min-h-[100px] p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border-none resize-none text-sm outline-none focus:ring-2 focus:ring-orange-500/50 transition-all dark:text-slate-200"
                          defaultValue="Senior Product Designer with 5+ years of experience. Love creating clean and user-friendly interfaces."
                        />
                    </div>
                    
                    <div className="pt-4 flex justify-end">
                       <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-8">Save Changes</Button>
                    </div>
                  </div>
                </div>
              </Card>
            </TabsContent>

            {/* Notifications Tab */}
            <TabsContent value="notifications" className="space-y-6 mt-0">
               <Card className="p-6 border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                  <div className="space-y-6 pb-6">
                      <div className="flex items-center justify-between">
                         <h3 className="text-xl font-bold text-slate-900 dark:text-white">Email Notifications</h3>
                         <Badge variant="secondary" className="bg-blue-50 text-blue-600 dark:bg-blue-900/30">Primary Email</Badge>
                      </div>
                      
                      {[
                        { title: "Task Updates", desc: "Receive updates when a task status changes", checked: true },
                        { title: "Project Deadlines", desc: "Get notified 24 hours before a project deadline", checked: true },
                        { title: "Team Comments", desc: "When someone mentions you in a comment", checked: true },
                        { title: "Weekly Report", desc: "Receive a weekly summary of your productivity", checked: false },
                      ].map((item, i) => (
                        <div key={i} className="flex items-center justify-between">
                           <div>
                              <p className="font-medium text-slate-900 dark:text-white">{item.title}</p>
                              <p className="text-sm text-slate-500 dark:text-slate-400">{item.desc}</p>
                           </div>
                           <Checkbox defaultChecked={item.checked} className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600" />
                        </div>
                      ))}
                  </div>

                  <div className="space-y-6 pt-6">
                      <div className="flex items-center justify-between">
                         <h3 className="text-xl font-bold text-slate-900 dark:text-white">Push Notifications</h3>
                         <Badge variant="secondary" className="bg-purple-50 text-purple-600 dark:bg-purple-900/30">Mobile & Web</Badge>
                      </div>

                       {[
                        { title: "Direct Messages", desc: "Instant notifications for private messages", checked: true },
                        { title: "Desktop Sounds", desc: "Play a sound when a notification arrives", checked: false },
                        { title: "Meeting Reminders", desc: "Get notified 5 minutes before a meeting", checked: true },
                      ].map((item, i) => (
                        <div key={i} className="flex items-center justify-between">
                           <div>
                              <p className="font-medium text-slate-900 dark:text-white">{item.title}</p>
                              <p className="text-sm text-slate-500 dark:text-slate-400">{item.desc}</p>
                           </div>
                           <Checkbox defaultChecked={item.checked} className="data-[state=checked]:bg-purple-600 data-[state=checked]:border-purple-600"/>
                        </div>
                      ))}
                  </div>
               </Card>
            </TabsContent>

             {/* Security Tab */}
             <TabsContent value="security" className="space-y-6 mt-0">
               <Card className="p-6 border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900">
                  <div className="flex items-center gap-4 mb-6">
                     <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl">
                        <Shield className="w-8 h-8 text-emerald-600" />
                     </div>
                     <div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Security Settings</h3>
                        <p className="text-slate-500 dark:text-slate-400 text-sm">Manage your password and authentication methods</p>
                     </div>
                  </div>

                  <div className="space-y-6 border-t border-slate-100 dark:border-slate-800 pt-6">
                     <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                           <p className="font-medium text-slate-900 dark:text-white">Change Password</p>
                           <p className="text-sm text-slate-500 dark:text-slate-400">Last changed 3 months ago</p>
                        </div>
                        <Button variant="outline" className="rounded-xl border-slate-200 dark:border-slate-700">Update Password</Button>
                     </div>

                     <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                           <p className="font-medium text-slate-900 dark:text-white">Two-Factor Authentication</p>
                           <p className="text-sm text-slate-500 dark:text-slate-400">Add an extra layer of security to your account</p>
                        </div>
                        <Button className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white">Enable 2FA</Button>
                     </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                           <p className="font-medium text-slate-900 dark:text-white">Active Sessions</p>
                           <p className="text-sm text-slate-500 dark:text-slate-400">Manage devices logged into your account</p>
                        </div>
                         <Button variant="ghost" className="text-slate-500 hover:text-slate-900 dark:hover:text-white">View Devices</Button>
                     </div>
                  </div>
               </Card>
            </TabsContent>

             {/* Appearance Tab */}
             <TabsContent value="appearance" className="space-y-6 mt-0">
               <Card className="p-6 border-none shadow-sm rounded-3xl bg-white dark:bg-slate-900">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Appearence Preferences</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div 
                        onClick={() => theme === 'dark' && toggleTheme()}
                        className={`cursor-pointer rounded-2xl border-2 p-4 transition-all ${theme === 'light' ? 'border-orange-500 bg-orange-50/50' : 'border-slate-200 dark:border-slate-700'}`}
                      >
                         <div className="flex justify-between items-start mb-4">
                             <div className="p-2 bg-white rounded-lg shadow-sm">
                                <Sun className="w-6 h-6 text-orange-500" />
                             </div>
                             {theme === 'light' && <div className="w-3 h-3 bg-orange-500 rounded-full" />}
                         </div>
                         <p className="font-bold text-slate-900 dark:text-white">Light Mode</p>
                         <p className="text-xs text-slate-500 mt-1">Default light appearance</p>
                      </div>

                      <div 
                        onClick={() => theme === 'light' && toggleTheme()}
                        className={`cursor-pointer rounded-2xl border-2 p-4 transition-all ${theme === 'dark' ? 'border-orange-500 bg-slate-800' : 'border-slate-200 dark:border-slate-700'}`}
                      >
                         <div className="flex justify-between items-start mb-4">
                             <div className="p-2 bg-slate-900 rounded-lg shadow-sm">
                                <Moon className="w-6 h-6 text-white" />
                             </div>
                             {theme === 'dark' && <div className="w-3 h-3 bg-orange-500 rounded-full" />}
                         </div>
                         <p className="font-bold text-slate-900 dark:text-white">Dark Mode</p>
                         <p className="text-xs text-slate-500 mt-1">Easy on the eyes</p>
                      </div>
                  </div>

                  <div className="mt-8 space-y-4">
                      <h4 className="font-medium text-slate-900 dark:text-white">Language</h4>
                      <div className="flex items-center gap-4">
                         <Button variant="outline" className="justify-start gap-2 rounded-xl border-orange-500 bg-orange-50 dark:bg-orange-900/10 text-orange-600 dark:text-orange-400 w-40">
                            <Globe className="w-4 h-4" /> English (US)
                         </Button>
                         <Button variant="ghost" className="justify-start gap-2 rounded-xl text-slate-500 w-40">
                             Spanish
                         </Button>
                         <Button variant="ghost" className="justify-start gap-2 rounded-xl text-slate-500 w-40">
                             French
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
