import ZanayaChat from '@/components/zanaya-chat';

export default function Home() {
  return (
    <main className="flex h-[100dvh] items-center justify-center bg-background p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-4xl">
        <ZanayaChat />
      </div>
    </main>
  );
}
