import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUpdateUserProfile, useChangePassword, useGetSavedDestinations, getGetSavedDestinationsQueryKey, useUnsaveDestination } from "@workspace/api-client-react";
import { useMutation } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Loader2, MapPin, Trash2, User, Lock, Globe, AlertTriangle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useLocation } from "wouter";

export default function Profile() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [, setLocation] = useLocation();

  // Profile form
  const [name, setName] = useState(user?.name || "");
  const [preferredCurrency, setPreferredCurrency] = useState(user?.preferredCurrency || "USD");
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || "en");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const updateProfile = useUpdateUserProfile();

  const handleSaveProfile = async () => {
    try {
      await updateProfile.mutateAsync({ data: { name, preferredCurrency, preferredLanguage, avatarUrl: avatarUrl || undefined } });
      toast({ title: "Profile updated!" });
    } catch {
      toast({ title: "Failed to update profile", variant: "destructive" });
    }
  };

  // Delete Account
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const deleteAccount = useMutation({
    mutationFn: () => customFetch("/api/v1/users/me", { method: "DELETE" }),
  });
  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== "DELETE") {
      toast({ title: 'Type DELETE to confirm', variant: "destructive" }); return;
    }
    try {
      await deleteAccount.mutateAsync();
      toast({ title: "Account deleted. Goodbye!" });
      logout();
      setLocation("/");
    } catch {
      toast({ title: "Failed to delete account", variant: "destructive" });
    }
  };

  // Change Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const changePassword = useChangePassword();

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) { toast({ title: "Fill in all password fields", variant: "destructive" }); return; }
    if (newPassword !== confirmPassword) { toast({ title: "Passwords do not match", variant: "destructive" }); return; }
    if (newPassword.length < 6) { toast({ title: "Password must be at least 6 characters", variant: "destructive" }); return; }
    try {
      await changePassword.mutateAsync({ data: { currentPassword, newPassword } });
      toast({ title: "Password changed successfully!" });
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
    } catch {
      toast({ title: "Failed to change password. Check your current password.", variant: "destructive" });
    }
  };

  // Saved Destinations
  const { data: savedDests = [], isLoading: loadingSaved } = useGetSavedDestinations({
    query: { queryKey: getGetSavedDestinationsQueryKey() },
  });
  const unsave = useUnsaveDestination();
  const handleUnsave = async (destId: number) => {
    try {
      await unsave.mutateAsync({ destinationId: destId });
      qc.invalidateQueries({ queryKey: getGetSavedDestinationsQueryKey() });
      toast({ title: "Removed from saved" });
    } catch {
      toast({ title: "Failed to unsave", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto pb-20 md:pb-0">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Profile & Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account and preferences.</p>
      </div>

      {/* Avatar */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><User className="h-4 w-4" /> Personal Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Avatar preview */}
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border-2 border-border">
              {avatarUrl ? (
                <img src={avatarUrl} alt={name} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
              ) : (
                <span className="text-2xl font-bold text-primary">{name?.charAt(0)?.toUpperCase() || "?"}</span>
              )}
            </div>
            <div className="flex-1">
              <Label>Avatar URL <span className="text-xs text-muted-foreground">(optional)</span></Label>
              <Input placeholder="https://..." value={avatarUrl} onChange={e => setAvatarUrl(e.target.value)} className="mt-1" />
            </div>
          </div>

          <div>
            <Label>Full Name</Label>
            <Input value={name} onChange={e => setName(e.target.value)} className="mt-1" />
          </div>

          <div>
            <Label>Email</Label>
            <Input value={user?.email || ""} disabled className="mt-1 bg-muted" />
            <p className="text-xs text-muted-foreground mt-1">Email cannot be changed</p>
          </div>

          <div>
            <Label className="flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> Preferred Currency</Label>
            <Select value={preferredCurrency} onValueChange={setPreferredCurrency}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["USD", "EUR", "GBP", "JPY", "INR", "AUD", "CAD", "CHF", "CNY"].map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> Preferred Language</Label>
            <Select value={preferredLanguage} onValueChange={setPreferredLanguage}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[
                  { code: "en", label: "English" },
                  { code: "hi", label: "Hindi (हिन्दी)" },
                  { code: "fr", label: "French (Français)" },
                  { code: "de", label: "German (Deutsch)" },
                  { code: "es", label: "Spanish (Español)" },
                  { code: "ja", label: "Japanese (日本語)" },
                  { code: "pt", label: "Portuguese (Português)" },
                  { code: "ar", label: "Arabic (العربية)" },
                ].map(l => (
                  <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleSaveProfile} disabled={updateProfile.isPending}>
            {updateProfile.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save Profile
          </Button>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Lock className="h-4 w-4" /> Change Password</CardTitle>
          <CardDescription>Update your password to keep your account secure.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Current Password</Label>
            <Input type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} className="mt-1" placeholder="Enter current password" />
          </div>
          <div>
            <Label>New Password</Label>
            <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="mt-1" placeholder="At least 6 characters" />
          </div>
          <div>
            <Label>Confirm New Password</Label>
            <Input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="mt-1" placeholder="Repeat new password" />
          </div>
          <Button onClick={handleChangePassword} disabled={changePassword.isPending} variant="outline">
            {changePassword.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Change Password
          </Button>
        </CardContent>
      </Card>

      {/* Saved Destinations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><MapPin className="h-4 w-4" /> Saved Destinations</CardTitle>
          <CardDescription>Destinations you've bookmarked for future trips.</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingSaved ? (
            <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
          ) : savedDests.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <MapPin className="h-8 w-8 mx-auto mb-2 opacity-40" />
              No saved destinations yet. Explore and save your favorites!
            </div>
          ) : (
            <div className="space-y-3">
              {savedDests.map((dest: any) => (
                <div key={dest.id} className="flex items-center gap-3 group">
                  <div className="h-10 w-10 rounded-md overflow-hidden bg-muted shrink-0">
                    {dest.imageUrl ? <img src={dest.imageUrl} alt={dest.cityName} className="w-full h-full object-cover" /> : <MapPin className="h-5 w-5 m-2.5 text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{dest.cityName}</p>
                    <p className="text-xs text-muted-foreground">{dest.countryName}</p>
                  </div>
                  <Badge variant="outline" className="text-xs">{dest.costIndex}/100</Badge>
                  <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive" onClick={() => handleUnsave(dest.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-destructive">
            <AlertTriangle className="h-4 w-4" /> Danger Zone
          </CardTitle>
          <CardDescription>These actions are permanent and cannot be undone.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 border border-destructive/30 rounded-lg bg-destructive/5">
            <div>
              <p className="font-medium text-sm">Delete Account</p>
              <p className="text-xs text-muted-foreground mt-0.5">Permanently delete your account and all associated data.</p>
            </div>
            <Button variant="destructive" size="sm" onClick={() => { setDeleteOpen(true); setDeleteConfirmText(""); }}>
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Delete Account Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" /> Delete Your Account
            </DialogTitle>
            <DialogDescription>
              This will permanently delete your account, all your trips, expenses, notes, and packing lists. This action <strong>cannot</strong> be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">To confirm, type <strong>DELETE</strong> below:</p>
            <Input
              placeholder="Type DELETE here"
              value={deleteConfirmText}
              onChange={e => setDeleteConfirmText(e.target.value)}
              className="border-destructive/50 focus-visible:ring-destructive"
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={deleteAccount.isPending || deleteConfirmText !== "DELETE"}
            >
              {deleteAccount.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Yes, Delete Everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
