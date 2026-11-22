import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';

import UserIcon from '@/assets/images/user-icon.png';
import { initials } from '@/lib/utils';

interface AvatarWithBadgeProps {
  name?: string;
  avatar?: string;
}

function AvatarWithBadge({ name = 'CN', avatar }: AvatarWithBadgeProps) {
  return (
    <Avatar className="size-8">
      <AvatarImage src={avatar ?? UserIcon} alt="Foto profil" />
      <AvatarFallback>{initials(name)}</AvatarFallback>
      <AvatarBadge className="bg-green-600 dark:bg-green-800" />
    </Avatar>
  );
}

export default AvatarWithBadge;
