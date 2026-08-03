export function EmptyState({ message = 'No results found.' }: { message?: string }) {
  return (
    <div className="text-center py-16 text-sm text-gray-400">
      {message}
    </div>
  )
}
