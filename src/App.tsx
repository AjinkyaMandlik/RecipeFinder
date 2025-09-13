import { useState } from "react";
import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { SearchBar } from "./components/SearchBar";
import { RecipeCard } from "./components/RecipeCard";
import { CreateRecipeForm } from "./components/CreateRecipeForm";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm h-16 flex justify-between items-center border-b shadow-sm px-4">
        <h2 className="text-xl font-semibold text-blue-600">SmartRecipeFinder</h2>
        <Authenticated>
          <SignOutButton />
        </Authenticated>
      </header>
      <main className="flex-1 p-8">
        <Content />
      </main>
      <Toaster />
    </div>
  );
}

function Content() {
  const loggedInUser = useQuery(api.auth.loggedInUser);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);

  if (loggedInUser === undefined) {
    return (
      <div className="flex justify-center items-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <Unauthenticated>
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-blue-600 mb-4">SmartRecipeFinder</h1>
          <p className="text-xl text-gray-600 mb-8">Discover and share amazing recipes</p>
          <SignInForm />
        </div>
      </Unauthenticated>

      <Authenticated>
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-blue-600 mb-4">
            Welcome back, {loggedInUser?.name || loggedInUser?.email}!
          </h1>
          <p className="text-lg text-gray-600">Find your next favorite recipe</p>
        </div>

        <div className="mb-8">
          <div className="flex gap-4 mb-6">
            <div className="flex-1">
              <SearchBar 
                onResults={setSearchResults}
                placeholder="Search recipes by title or ingredients..."
              />
            </div>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {showCreateForm ? "Cancel" : "Create Recipe"}
            </button>
          </div>

          {showCreateForm && (
            <div className="mb-8">
              <CreateRecipeForm onSuccess={() => setShowCreateForm(false)} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {searchResults.length > 0 ? (
            searchResults.map((recipe) => (
              <RecipeCard
                key={recipe._id}
                recipe={recipe}
                userId={loggedInUser?._id}
                onClick={() => {
                  // TODO: Navigate to recipe detail page
                  console.log("View recipe:", recipe._id);
                }}
              />
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <p className="text-gray-500 text-lg">
                Search for recipes to get started, or create your own!
              </p>
            </div>
          )}
        </div>
      </Authenticated>
    </div>
  );
}
