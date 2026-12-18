import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import UserIcon from '@/assets/images/user-icon.png';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';

const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Nama wajib diisi')
    .max(50, 'Nama maksimal 50 karakter'),
  bio: z
    .string()
    .trim()
    .max(500, 'Bio maksimal 500 karakter')
    .optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export interface UserProfile {
  displayName: string;
  email: string;
  bio?: string;
  avatar?: string;
}

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: UserProfile;
  onSave: (profile: UserProfile) => Promise<void> | void;
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function ProfileDialog({
  open,
  onOpenChange,
  profile,
  onSave,
}: ProfileDialogProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      displayName: profile.displayName,
      bio: profile.bio ?? '',
    },
  });

  const [saving, setSaving] = useState(false);
  const watchedName = useWatch({ control, name: 'displayName' });
  const watchedBio = useWatch({ control, name: 'bio' });

  async function onSubmit(values: ProfileFormValues) {
    setSaving(true);
    try {
      await onSave({
        displayName: values.displayName.trim(),
        email: profile.email,
        bio: values.bio?.trim() || undefined,
        avatar: profile.avatar,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-semibold">
            Edit Profil
          </DialogTitle>
          <DialogDescription>
            Perbarui informasi yang tampil di aplikasi.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
          aria-busy={saving}
        >
          <div className="flex items-center gap-4">
            <Avatar className="size-14">
              <AvatarImage src={profile.avatar ?? UserIcon} alt="" />
              <AvatarFallback>{initials(watchedName)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-medium">{watchedName || 'Nama Anda'}</p>
              <p className="truncate text-sm text-muted-foreground">
                {profile.email}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Nama Tampilan</Label>
            <Input
              id="profile-name"
              placeholder="Contoh: Bu Ratna"
              autoComplete="name"
              maxLength={50}
              aria-invalid={Boolean(errors.displayName)}
              aria-describedby={
                errors.displayName ? 'profile-name-error' : undefined
              }
              className="min-h-11 sm:min-h-8"
              {...register('displayName')}
            />
            {errors.displayName && (
              <p
                id="profile-name-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {errors.displayName.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-sm font-medium">Email</p>
            <div className="flex min-h-11 items-center rounded-md border border-input bg-muted/50 px-3 py-2 text-sm text-muted-foreground sm:min-h-8">
              <span className="truncate">{profile.email}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Email tidak dapat diubah di sini.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-bio">Bio (opsional)</Label>
            <textarea
              id="profile-bio"
              rows={3}
              maxLength={500}
              placeholder="Cerita singkat tentang Anda / usaha Anda"
              aria-invalid={Boolean(errors.bio)}
              aria-describedby={errors.bio ? 'profile-bio-error' : undefined}
              className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              {...register('bio')}
            />
            {errors.bio && (
              <p
                id="profile-bio-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {errors.bio.message}
              </p>
            )}
            <div className="flex justify-end">
              <span className="text-xs text-muted-foreground">
                {(watchedBio ?? '').length}/500
              </span>
            </div>
          </div>

          <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 sm:min-h-8"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              className="min-h-11 sm:min-h-8"
              disabled={!isDirty || saving}
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
