"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { InputField } from "@/components/member/fields";
import { Avatar, ErrorNotice, LoadMore, PageHeader } from "@/components/member/ui";
import { FormError } from "@/app/components/form-fields";
import { isApiError } from "@/lib/api/client";
import {
  allItems,
  useBlocks,
  useChangePassword,
  useDeleteAccount,
  useDeleteProfile,
  useMyProfile,
  useToggleBlock,
  useUpdatePhone,
} from "@/lib/api/queries";
import { useLogoutEverywhere, useMe } from "@/lib/auth/hooks";
import { clearProfileDraft } from "@/lib/profile/draft-store";
import { formatDate } from "@/lib/profile/format";
import {
  changePasswordSchema,
  phoneFormSchema,
  type ChangePasswordInput,
  type PhoneFormInput,
  type PhoneFormOutput,
} from "@/lib/validation/auth";

export default function SettingsView() {
  return (
    <div className="member-stack">
      <PageHeader
        eyebrow="Account"
        title={
          <>
            Your <em>settings.</em>
          </>
        }
      />
      <Section title="Mobile number" description="Shared only with members you connect with.">
        <PhoneForm />
      </Section>
      <Section title="Password" description="Changing it signs you out on every device.">
        <ChangePasswordForm />
      </Section>
      <Section title="Sessions" description="Signed in somewhere you don't recognise? Sign out everywhere.">
        <SignOutEverywhere />
      </Section>
      <Section title="Blocked members" description="They can't see you and you can't see them.">
        <BlockedList />
      </Section>
      <Section title="Delete" description="These actions can't be undone.">
        <DangerZone />
      </Section>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="member-card-title">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function PhoneForm() {
  const me = useMe();
  if (me.isPending) return <Skeleton className="h-10 w-full" />;
  if (me.isError) return <ErrorNotice error={me.error} />;
  return <PhoneFormInner current={me.data.phone ?? ""} />;
}

function PhoneFormInner({ current }: { current: string }) {
  const update = useUpdatePhone();
  const { register, handleSubmit, formState: { errors, isDirty }, reset } = useForm<PhoneFormInput, unknown, PhoneFormOutput>({
    resolver: zodResolver(phoneFormSchema),
    defaultValues: { phone: current },
  });

  const onSubmit = handleSubmit(({ phone }) =>
    update.mutate(phone || null, {
      onSuccess: (user) => {
        reset({ phone: user.phone ?? "" });
        toast.success(user.phone ? "Mobile number saved." : "Mobile number removed.");
      },
    }),
  );

  return (
    <form className="settings-form" onSubmit={onSubmit} noValidate>
      <InputField
        label="Mobile number"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="+91 98765 43210"
        description="Include the country code. Leave empty to remove it."
        error={errors.phone?.message}
        {...register("phone")}
      />
      <FormError message={isApiError(update.error, 409) ? "That number is already used by another account." : update.error?.message} />
      <Button type="submit" disabled={!isDirty || update.isPending}>
        {update.isPending ? "Saving…" : "Save number"}
      </Button>
    </form>
  );
}

/** After a password change or account deletion the API has ended every session. */
function useEndSession() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return (to: string) => {
    queryClient.clear();
    clearProfileDraft();
    router.replace(to);
    router.refresh();
  };
}

function ChangePasswordForm() {
  const change = useChangePassword();
  const endSession = useEndSession();
  const { register, handleSubmit, formState: { errors } } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(({ currentPassword, newPassword }) =>
    change.mutate({ currentPassword, newPassword }, { onSuccess: () => endSession("/login?reset=1") }),
  );

  return (
    <form className="settings-form" onSubmit={onSubmit} noValidate>
      <InputField label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register("currentPassword")} />
      <InputField label="New password" type="password" autoComplete="new-password" description="At least 8 characters, with a letter and a number." error={errors.newPassword?.message} {...register("newPassword")} />
      <InputField label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register("confirmPassword")} />
      <FormError message={isApiError(change.error, 401) ? "Your current password is incorrect." : change.error?.message} />
      <Button type="submit" disabled={change.isPending}>
        {change.isPending ? "Changing…" : "Change password"}
      </Button>
    </form>
  );
}

function SignOutEverywhere() {
  const logoutAll = useLogoutEverywhere();
  const endSession = useEndSession();
  return (
    <>
      <Button variant="outline" disabled={logoutAll.isPending} onClick={() => logoutAll.mutate(undefined, { onSuccess: () => endSession("/login") })}>
        {logoutAll.isPending ? "Signing out…" : "Sign out of all devices"}
      </Button>
      <FormError message={logoutAll.error?.message} />
    </>
  );
}

function BlockedList() {
  const blocks = useBlocks();
  const toggle = useToggleBlock();
  const items = allItems(blocks.data);

  if (blocks.isPending) return <Skeleton className="h-16 w-full" />;
  if (blocks.isError) return <ErrorNotice error={blocks.error} retry={() => blocks.refetch()} />;
  if (items.length === 0) return <p className="field-hint">You haven&apos;t blocked anyone.</p>;

  return (
    <>
      <ul className="blocked-list">
        {items.map((b) => {
          const name = b.profile?.fullName ?? "Member";
          return (
            <li key={b.userId}>
              <Avatar name={name} photo={b.profile?.photo} size={40} />
              <span className="flex-1">
                <strong>{name}</strong>
                <small className="block text-muted-foreground">Blocked {formatDate(b.blockedAt)}</small>
              </span>
              <Button
                variant="outline"
                disabled={toggle.isPending}
                onClick={() =>
                  toggle.mutate(
                    { userId: b.userId, block: false },
                    { onSuccess: () => toast.success(`${name} has been unblocked.`), onError: (e) => toast.error(e.message) },
                  )
                }
              >
                Unblock
              </Button>
            </li>
          );
        })}
      </ul>
      <LoadMore query={blocks} />
    </>
  );
}

function DangerZone() {
  const mine = useMyProfile();
  const deleteProfile = useDeleteProfile();
  const deleteAccount = useDeleteAccount();
  const endSession = useEndSession();
  const [password, setPassword] = useState("");

  return (
    <div className="danger-zone">
      {mine.data && (
        <div className="danger-row">
          <div>
            <strong>Delete my profile</strong>
            <p className="field-hint">Removes your profile from Sona Matrimony. Your account stays, and you can create a new profile later.</p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">Delete profile</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your profile?</AlertDialogTitle>
                <AlertDialogDescription>
                  Your profile, photos and preferences will be removed. If you only want a break, hide your profile instead.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep it</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() =>
                    deleteProfile.mutate(undefined, {
                      onSuccess: () => toast.success("Your profile has been deleted."),
                      onError: (e) => toast.error(e.message),
                    })
                  }
                >
                  Delete profile
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}

      <div className="danger-row">
        <div>
          <strong>Delete my account</strong>
          <p className="field-hint">Permanently removes your account, profile, interests, shortlist and messages.</p>
        </div>
        <AlertDialog
          onOpenChange={(open) => {
            if (open) return;
            setPassword("");
            deleteAccount.reset();
          }}
        >
          <AlertDialogTrigger asChild>
            <Button variant="destructive">Delete account</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account permanently?</AlertDialogTitle>
              <AlertDialogDescription>Enter your password to confirm. This can&apos;t be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <InputField label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <FormError message={isApiError(deleteAccount.error, 401) ? "That password is incorrect." : deleteAccount.error?.message} />
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <Button
                variant="destructive"
                disabled={!password || deleteAccount.isPending}
                onClick={() => deleteAccount.mutate(password, { onSuccess: () => endSession("/") })}
              >
                {deleteAccount.isPending ? "Deleting…" : "Delete forever"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
