"use client";

import MD5 from "crypto-js/md5";
import { BookOpen, CheckCircle2, Globe, MapPin, User } from "lucide-react";
import React, { useActionState } from "react";
import { Alert, AlertDescription } from "@/components/ui/Alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Input, Label, Textarea } from "@/components/ui";
import { updateProfile } from "../../auth/actions/auth";

export function ProfileTab({ profile }) {
  const [state, action, isPending] = useActionState(updateProfile, undefined);

  // Calculate Gravatar URL
  const email = profile?.user?.email;
  const emailHash = email ? MD5(email.trim().toLowerCase()).toString() : "";
  const gravatarUrl = `https://www.gravatar.com/avatar/${emailHash}?d=mp`;
  const finalAvatarUrl = profile?.avatarUrl || gravatarUrl;

  return (
    <form action={action} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <Card className="lg:col-span-1 items-center flex flex-col pt-12 text-center">
        <Avatar className="h-24 w-24 mb-6 shadow-xl border-4 border-primary/20">
          <AvatarImage src={finalAvatarUrl} />
          <AvatarFallback>
            {profile?.user?.name?.substring(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <CardTitle className="text-3xl mb-1">{profile?.user?.name}</CardTitle>
        <CardDescription className="mb-6">
          {profile?.user?.email}
        </CardDescription>

        <div className="w-full h-px bg-glass-border my-2" />

        <div className="w-full space-y-4 p-4 text-left">
          <div className="flex items-center gap-3 text-sm text-m">
            <MapPin className="w-4 h-4 text-primary" />
            {profile?.location || "Location not set"}
          </div>
          <div className="flex items-center gap-3 text-sm text-m">
            <Globe className="w-4 h-4 text-primary" />
            {profile?.website || "Website not set"}
          </div>
        </div>
      </Card>

      <div className="lg:col-span-2 space-y-6">
        {state?.message && (
          <Alert
            variant={state.success ? "default" : "destructive"}
            className={
              state.success
                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
                : ""
            }
          >
            <div className="flex items-center gap-2">
              {state.success && <CheckCircle2 className="w-4 h-4" />}
              <AlertDescription>{state.message}</AlertDescription>
            </div>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Account Details</CardTitle>
            <CardDescription>
              Update your personal information and biography.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">Display Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-m" />
                  <Input
                    id="name"
                    name="name"
                    defaultValue={profile?.user?.name}
                    className="pl-10 h-11"
                    disabled={isPending}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-m" />
                  <Input
                    id="location"
                    name="location"
                    defaultValue={profile?.location}
                    className="pl-10 h-11"
                    disabled={isPending}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="website">Website URL</Label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-m" />
                <Input
                  id="website"
                  name="website"
                  type="url"
                  defaultValue={profile?.website}
                  className="pl-10 h-11"
                  disabled={isPending}
                  placeholder="https://example.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Biography</Label>
              <div className="relative">
                <BookOpen className="absolute left-3 top-3 w-4 h-4 text-m z-10" />
                <Textarea
                  id="bio"
                  name="bio"
                  className="pl-10"
                  defaultValue={profile?.bio}
                  disabled={isPending}
                  placeholder="Tell us a little about yourself..."
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="justify-end bg-white/5 p-6 rounded-b-2xl">
            <Button type="submit" loading={isPending} className="px-8 h-11">
              Save Changes
            </Button>
          </CardFooter>
        </Card>
      </div>
    </form>
  );
}

