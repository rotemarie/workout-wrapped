import Link from 'next/link'

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams

  const errorMessages: Record<string, string> = {
    strava_denied: 'Strava authorization was denied.',
    strava_error: 'Something went wrong connecting to Strava. Try again.',
  }

  return (
    <main className="min-h-screen bg-[#111] text-white flex flex-col items-center justify-center px-4">
      <div className="max-w-md w-full">
        {/* Logo */}
        <div className="text-center mb-12">
          <div className="text-5xl mb-3">🏅</div>
          <h1 className="text-3xl font-black tracking-tight">Workout Stats</h1>
          <p className="text-white/50 mt-2 text-sm">
            Turn your workouts into shareable content
          </p>
        </div>

        {/* Cards */}
        <div className="flex flex-col gap-4">
          <a
            href="/api/strava/auth"
            className="block p-5 rounded-2xl border border-white/10 hover:border-orange-500/60 bg-white/5 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #FC4C02, #ff7043)' }}
              >
                🏃
              </div>
              <div>
                <div className="font-bold text-base group-hover:text-orange-400 transition-colors">
                  Connect Strava
                </div>
                <div className="text-white/50 text-xs mt-0.5">
                  Sync your recent activities automatically
                </div>
              </div>
              <span className="ml-auto text-white/20 group-hover:text-orange-500 transition-colors text-xl">
                →
              </span>
            </div>
          </a>

          <Link
            href="/garmin"
            className="block p-5 rounded-2xl border border-white/10 hover:border-blue-500/60 bg-white/5 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #1565C0, #42a5f5)' }}
              >
                ⌚
              </div>
              <div>
                <div className="font-bold text-base group-hover:text-blue-400 transition-colors">
                  Upload Garmin FIT
                </div>
                <div className="text-white/50 text-xs mt-0.5">
                  Export from Garmin Connect and upload here
                </div>
              </div>
              <span className="ml-auto text-white/20 group-hover:text-blue-500 transition-colors text-xl">
                →
              </span>
            </div>
          </Link>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm text-center">
            {errorMessages[error] ?? 'Something went wrong.'}
          </div>
        )}

        <div className="mt-10 text-center text-white/20 text-xs">
          Connect → Pick a workout → Design your card → Download
        </div>
      </div>
    </main>
  )
}
