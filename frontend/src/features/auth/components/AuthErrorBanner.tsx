import { FeedbackBanner } from '@/components/ui/FeedbackBanner';

interface AuthErrorBannerProps {
  message: string | null;
}

export function AuthErrorBanner({ message }: AuthErrorBannerProps) {
  return <FeedbackBanner message={message} variant="error" />;
}
