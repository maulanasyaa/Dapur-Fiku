import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Camera, LogOut } from 'lucide-react';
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
  displayName: z.string().min(1, 'Nama wajib diisi'),
  bio: z.string().max(160, 'Bio maksimal 160 karakter').optional(),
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
  onSave: (profile: UserProfile) => void;
  onLogout?: () => void | Promise<void>;
  loggingOut?: boolean;
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2MB

export function ProfileDialog({
  open,
  onOpenChange,
  profile,
  onSave,
  onLogout,
  loggingOut,
}: ProfileDialogProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      displayName: profile.displayName,
      bio: profile.bio ?? '',
    },
  });

  const [avatar, setAvatar] = useState<string | undefined>(profile.avatar);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Foto dianggap berubah jika berbeda dari foto yang tersimpan.
  const avatarDirty = avatar !== profile.avatar;

  const watchedName = watch('displayName');

  function handleAvatarChange(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    if (file.size > MAX_AVATAR_BYTES) return;

    const reader = new FileReader();
    reader.onload = () => setAvatar(reader.result as string);
    reader.readAsDataURL(file);
  }

  function onSubmit(values: ProfileFormValues) {
    onSave({
      displayName: values.displayName.trim(),
      email: profile.email,
      bio: values.bio?.trim() || undefined,
      avatar,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-semibold">
            Edit Profil
          </DialogTitle>
          <DialogDescription>
            Perbarui informasi yang tampil di aplikasi.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Ganti foto profil"
              className="group relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Avatar className="size-14">
                <AvatarImage
                  src={avatar ?? UserIcon}
                  alt="Foto profil"
                />
                <AvatarFallback>{initials(watchedName)}</AvatarFallback>
              </Avatar>
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                <Camera className="size-5 text-white" aria-hidden />
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => handleAvatarChange(event.target.files?.[0])}
            />
            <div>
              <p className="font-medium">{watchedName || 'Nama Anda'}</p>
              <p className="text-sm text-muted-foreground">{profile.email}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Nama Tampilan</Label>
            <Input
              id="profile-name"
              placeholder="Contoh: Bu Ratna"
              autoComplete="name"
              {...register('displayName')}
            />
            {errors.displayName && (
              <p role="alert" className="text-xs text-destructive">
                {errors.displayName.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Email</Label>
            <div className="rounded-md border border-input bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
              {profile.email}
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
              placeholder="Cerita singkat tentang Anda / usaha Anda"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              {...register('bio')}
            />
            {errors.bio && (
              <p role="alert" className="text-xs text-destructive">
                {errors.bio.message}
              </p>
            )}
            <div className="flex justify-end">
              <span className="text-xs text-muted-foreground">
                {(watch('bio') ?? '').length}/160
              </span>
            </div>
          </div>

          <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {onLogout && (
              <Button
                type="button"
                variant="destructive"
                onClick={onLogout}
                disabled={loggingOut}
                className="sm:mr-auto"
              >
                <LogOut className="size-4" aria-hidden />
                {loggingOut ? 'Keluar...' : 'Logout'}
              </Button>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={!isDirty && !avatarDirty}>
                Simpan Perubahan
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
