import { Suspense } from 'react';
import { BriefView } from '@/components/brief-view';
import { Skeletons } from '@/components/states';

export default function BriefPage() {
  return (
    <Suspense fallback={<Skeletons count={6} className="h-72" />}>
      <BriefView />
    </Suspense>
  );
}
