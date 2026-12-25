import { CreateIncidentForm } from '@/components/home/CreateIncidentForm'
import { HomePanel } from '@/components/home/HomePanel'
import { PublicIncidents } from '@/components/home/PublicIncidents'

export default function HomePage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:grid md:grid-cols-[2fr_3fr] md:grid-rows-1 md:overflow-hidden">
      <HomePanel />
      <main className="grow bg-aib-surface pt-6 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] text-aib-fg md:flex md:overflow-y-auto md:p-8 lg:p-10 dark:bg-aib-surface-dark dark:text-aib-fg-inverse">
        <div className="flex w-full flex-col gap-8 md:m-auto md:max-w-2xl md:gap-10">
          <CreateIncidentForm />
          <PublicIncidents />
        </div>
      </main>
    </div>
  )
}
