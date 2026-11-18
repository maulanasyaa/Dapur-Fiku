import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';

import UserIcon from '@/assets/images/user-icon.png';

function AvatarWithBadge() {
  return (
    <Avatar>
      <AvatarImage src={UserIcon} alt="@shadcn" />
      <AvatarFallback>CN</AvatarFallback>
      <AvatarBadge className="bg-green-600 dark:bg-green-800" />
    </Avatar>
  );
}

export default AvatarWithBadge;
