# SmartRecipeFinder - Convex Setup

## Quick Start

1. **Install Convex CLI** (if not already installed):
   ```bash
   npm install -g convex
   ```

2. **Initialize and deploy**:
   ```bash
   npx convex dev
   ```
   This will:
   - Set up your Convex deployment
   - Generate TypeScript types
   - Start watching for changes

3. **Import sample data** (optional):
   ```bash
   npx convex import convex/sampleData.jsonl
   ```

4. **Start the frontend**:
   ```bash
   npm run dev
   ```

## Project Structure

- `convex/schema.ts` - Database schema with search indexes
- `convex/functions/queries.ts` - Search and data retrieval
- `convex/functions/mutations.ts` - CRUD operations
- `convex/actions/uploadImage.ts` - File upload handling
- `src/components/` - React components for UI

## Key Features

### Recipe Search
```tsx
const results = useQuery(api.functions.queries.searchRecipes, {
  query: "pasta",
  paginationOpts: { numItems: 20, cursor: null }
});
```

### Image Upload
1. Generate upload URL: `useMutation(api.functions.mutations.generateUploadUrl)`
2. POST file to URL
3. Save returned `storageId` to recipe

### Real-time Updates
All queries are live-updating thanks to Convex's reactive nature!

## Environment
- TypeScript
- React + Vite
- TailwindCSS
- Convex (database, auth, file storage, search)
