import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';

import UserIcon from '@/assets/images/user-icon.png';
import { initials } from '@/lib/utils';

interface ProfileAvatarProps {
  name?: string;
  avatar?: string;
}

function ProfileAvatar({ name = '', avatar }: ProfileAvatarProps) {
  return (
    <Avatar className="size-8">
      <AvatarImage src={avatar ?? UserIcon} alt="" />
      <AvatarFallback>{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

export default ProfileAvatar;
