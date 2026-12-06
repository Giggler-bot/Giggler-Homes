import { createFileRoute } from '@tanstack/react-router'


function HomePage() {
  return (
    <main className="min-h-screen bg-surface p-8">
      <h1 className="text-3xl font-bold text-brand-primary">
        Giggler Homes
      </h1>

      <p className="mt-2 text-gray-600">
        Find your next property in Ghana.
      </p>
    </main>
  )
}

export const Route = createFileRoute('/')({
  component: HomePage,
})