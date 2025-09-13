import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

interface Recipe {
  _id: Id<"recipes">;
  title: string;
  description?: string;
  cookTimeMinutes?: number;
  servings?: number;
  dietTags: string[];
  tags: string[];
  imageUrl?: string;
  author?: { name?: string };
  chef?: { displayName: string };
}

interface RecipeCardProps {
  recipe: Recipe;
  userId?: Id<"users">;
  onClick?: () => void;
}

export function RecipeCard({ recipe, userId, onClick }: RecipeCardProps) {
  const toggleFavorite = useMutation(api.functions.mutations.toggleFavorite);
  
  const isFavorited = useQuery(
    api.functions.queries.isFavorited,
    userId ? { userId, recipeId: recipe._id } : "skip"
  );

  const handleFavorite = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!userId) return;
    
    await toggleFavorite({ recipeId: recipe._id });
  };

  return (
    <div 
      className="bg-white rounded-lg shadow-md overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
      onClick={onClick}
    >
      {recipe.imageUrl && (
        <img
          src={recipe.imageUrl}
          alt={recipe.title}
          className="w-full h-48 object-cover"
        />
      )}
      
      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
            {recipe.title}
          </h3>
          {userId && (
            <button
              onClick={handleFavorite}
              className={`ml-2 p-1 rounded ${
                isFavorited 
                  ? "text-red-500 hover:text-red-600" 
                  : "text-gray-400 hover:text-red-500"
              }`}
            >
              ♥
            </button>
          )}
        </div>

        {recipe.description && (
          <p className="text-gray-600 text-sm mb-3 line-clamp-2">
            {recipe.description}
          </p>
        )}

        <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
          {recipe.cookTimeMinutes && (
            <span>🕒 {recipe.cookTimeMinutes}m</span>
          )}
          {recipe.servings && (
            <span>👥 {recipe.servings} servings</span>
          )}
        </div>

        <div className="flex flex-wrap gap-1 mb-3">
          {recipe.dietTags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full"
            >
              {tag}
            </span>
          ))}
          {recipe.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="text-xs text-gray-500">
          by {recipe.chef?.displayName || recipe.author?.name || "Unknown"}
        </div>
      </div>
    </div>
  );
}
