import { query } from "../_generated/server";
import { v } from "convex/values";
import { paginationOptsValidator } from "convex/server";

/**
 * Search recipes by title or ingredients with optional filtering
 */
export const searchRecipes = query({
  args: {
    query: v.string(),
    dietTags: v.optional(v.array(v.string())),
    tags: v.optional(v.array(v.string())),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    let results;

    // Try title search first, then ingredients search
    if (args.query.trim()) {
      results = await ctx.db
        .query("recipes")
        .withSearchIndex("search_title", (q) => q.search("title", args.query))
        .paginate(args.paginationOpts);
    } else {
      // No search query, just get recent recipes
      results = await ctx.db
        .query("recipes")
        .order("desc")
        .paginate(args.paginationOpts);
    }
    
    // Enrich with author and image URLs
    const enrichedPage = await Promise.all(
      results.page.map(async (recipe: any) => {
        const author = await ctx.db.get(recipe.authorId);
        const chef = recipe.chefId ? await ctx.db.get(recipe.chefId) : null;
        const imageUrl = recipe.imageId ? await ctx.storage.getUrl(recipe.imageId) : null;
        
        return {
          ...recipe,
          author: author ? { name: (author as any).name, email: (author as any).email } : null,
          chef: chef ? { displayName: (chef as any).displayName } : null,
          imageUrl,
        };
      })
    );

    return {
      ...results,
      page: enrichedPage,
    };
  },
});

/**
 * Get a single recipe with full details including reviews
 */
export const getRecipe = query({
  args: { id: v.id("recipes") },
  handler: async (ctx, args) => {
    const recipe = await ctx.db.get(args.id);
    if (!recipe) return null;

    const author = await ctx.db.get(recipe.authorId);
    const chef = recipe.chefId ? await ctx.db.get(recipe.chefId) : null;
    const imageUrl = recipe.imageId ? await ctx.storage.getUrl(recipe.imageId) : null;

    // Get reviews with user info
    const reviews = await ctx.db
      .query("reviews")
      .withIndex("by_recipe", (q) => q.eq("recipeId", args.id))
      .collect();

    const enrichedReviews = await Promise.all(
      reviews.map(async (review) => {
        const user = await ctx.db.get(review.userId);
        return {
          ...review,
          user: user ? { name: (user as any).name } : null,
        };
      })
    );

    // Calculate average rating
    const avgRating = reviews.length > 0 
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
      : 0;

    return {
      ...recipe,
      author: author ? { name: (author as any).name, email: (author as any).email } : null,
      chef: chef ? { displayName: (chef as any).displayName, cuisines: (chef as any).cuisines } : null,
      imageUrl,
      reviews: enrichedReviews,
      avgRating,
      reviewCount: reviews.length,
    };
  },
});

/**
 * List recipes by a specific chef
 */
export const listRecipesByChef = query({
  args: { 
    chefId: v.id("chefs"),
    take: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const recipes = await ctx.db
      .query("recipes")
      .withIndex("by_chef", (q) => q.eq("chefId", args.chefId))
      .order("desc")
      .take(args.take ?? 20);

    return Promise.all(
      recipes.map(async (recipe) => {
        const imageUrl = recipe.imageId ? await ctx.storage.getUrl(recipe.imageId) : null;
        return { ...recipe, imageUrl };
      })
    );
  },
});

/**
 * Get user's favorite recipes
 */
export const getUserFavorites = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const favorites = await ctx.db
      .query("favorites")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const recipes = await Promise.all(
      favorites.map(async (fav) => {
        const recipe = await ctx.db.get(fav.recipeId);
        if (!recipe) return null;
        
        const imageUrl = recipe.imageId ? await ctx.storage.getUrl(recipe.imageId) : null;
        return { ...recipe, imageUrl };
      })
    );

    return recipes.filter(Boolean);
  },
});

/**
 * Check if a recipe is favorited by a user
 */
export const isFavorited = query({
  args: { 
    userId: v.id("users"),
    recipeId: v.id("recipes"),
  },
  handler: async (ctx, args) => {
    const favorite = await ctx.db
      .query("favorites")
      .withIndex("by_user_and_recipe", (q) => 
        q.eq("userId", args.userId).eq("recipeId", args.recipeId)
      )
      .first();
    
    return favorite !== null;
  },
});

/**
 * Get all chefs with their profile info
 */
export const listChefs = query({
  args: {},
  handler: async (ctx) => {
    const chefs = await ctx.db.query("chefs").collect();
    
    return Promise.all(
      chefs.map(async (chef) => {
        const user = await ctx.db.get(chef.userId);
        const profileImageUrl = chef.profileImage 
          ? await ctx.storage.getUrl(chef.profileImage) 
          : null;
        
        return {
          ...chef,
          user: user ? { name: (user as any).name, email: (user as any).email } : null,
          profileImageUrl,
        };
      })
    );
  },
});
