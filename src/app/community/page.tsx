import type { Metadata } from 'next';
import { CommunityPortalView } from '@/components/community/CommunityPortalView';

export const metadata: Metadata = {
  title: 'Community Portal | Samagna',
  description:
    'Community Portal for forest produce collectors and SHGs across Odisha to record harvests, check MSP rates, track batches, and view settlements.',
};

export default function CommunityPage() {
  return <CommunityPortalView />;
}
