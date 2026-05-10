import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUpdateUserProfile, useChangePassword, useGetSavedDestinations, getGetSavedDestinationsQueryKey, useUnsaveDestination } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Loader2, MapPin, Trash2, User, Lock, Globe } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  // Profile form
  const [name, setName] = useState(user?.name || "");
  const [preferredCurrency, setPreferredCurrency] = useState(user?.preferredCurrency || "USD");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const updateProfile = useUpdateUserProfile();

  const handleSaveProfile = async () => {
    try {
      await updateProfile.mutateAsync({ data: { name, preferredCurrency, avatarUrl: avatarUrl || undefined } });
      toast({ title: "Profile updated!" });
    } catch {
      toast({ title: "Failed to update profile", variant: "destructive" });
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

      {/* Account info */}
      <Card className="border-border/50">
        <CardContent className="p-5">
          <div className="flex items-center justify-between text-sm">
            <div>
              <p className="font-medium">Account Role</p>
              <p className="text-muted-foreground">{user?.role || "USER"}</p>
            </div>
            <Badge variant={user?.role === "ADMIN" ? "default" : "secondary"}>{user?.role || "USER"}</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
