import { mutation, internalQuery } from "../_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

/**
 * Create a new recipe
 */
export const createRecipe = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    ingredients: v.array(v.object({
      name: v.string(),
      qty: v.optional(v.string()),
    })),
    steps: v.array(v.string()),
    cookTimeMinutes: v.optional(v.number()),
    servings: v.optional(v.number()),
    dietTags: v.array(v.string()),
    tags: v.array(v.string()),
    chefId: v.optional(v.id("chefs")),
    imageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in to create recipe");
    }

    // Build searchable ingredients text
    const ingredientsText = args.ingredients
      .map(ing => `${ing.name} ${ing.qty || ""}`.trim())
      .join(" ");

    const recipeId = await ctx.db.insert("recipes", {
      ...args,
      authorId: userId,
      ingredientsText,
    });

    return recipeId;
  },
});

/**
 * Update an existing recipe
 */
export const updateRecipe = mutation({
  args: {
    id: v.id("recipes"),
    patch: v.object({
      title: v.optional(v.string()),
      description: v.optional(v.string()),
      ingredients: v.optional(v.array(v.object({
        name: v.string(),
        qty: v.optional(v.string()),
      }))),
      steps: v.optional(v.array(v.string())),
      cookTimeMinutes: v.optional(v.number()),
      servings: v.optional(v.number()),
      dietTags: v.optional(v.array(v.string())),
      tags: v.optional(v.array(v.string())),
      imageId: v.optional(v.id("_storage")),
    }),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    const recipe = await ctx.db.get(args.id);
    if (!recipe) {
      throw new Error("Recipe not found");
    }

    if (recipe.authorId !== userId) {
      throw new Error("Can only update your own recipes");
    }

    let updateData: any = { ...args.patch };

    // Rebuild ingredients text if ingredients changed
    if (args.patch.ingredients) {
      updateData.ingredientsText = args.patch.ingredients
        .map(ing => `${ing.name} ${ing.qty || ""}`.trim())
        .join(" ");
    }

    await ctx.db.patch(args.id, updateData);
    return args.id;
  },
});

/**
 * Delete a recipe and cascade related data
 */
export const deleteRecipe = mutation({
  args: { id: v.id("recipes") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    const recipe = await ctx.db.get(args.id);
    if (!recipe) {
      throw new Error("Recipe not found");
    }

    if (recipe.authorId !== userId) {
      throw new Error("Can only delete your own recipes");
    }

    // Delete related reviews and favorites
    const reviews = await ctx.db
      .query("reviews")
      .withIndex("by_recipe", (q) => q.eq("recipeId", args.id))
      .collect();
    
    const favorites = await ctx.db
      .query("favorites")
      .withIndex("by_recipe", (q) => q.eq("recipeId", args.id))
      .collect();

    for (const review of reviews) {
      await ctx.db.delete(review._id);
    }

    for (const favorite of favorites) {
      await ctx.db.delete(favorite._id);
    }

    await ctx.db.delete(args.id);
    return null;
  },
});

/**
 * Toggle favorite status for a recipe
 */
export const toggleFavorite = mutation({
  args: {
    recipeId: v.id("recipes"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    const existing = await ctx.db
      .query("favorites")
      .withIndex("by_user_and_recipe", (q) => 
        q.eq("userId", userId).eq("recipeId", args.recipeId)
      )
      .first();

    if (existing) {
      await ctx.db.delete(existing._id);
      return false; // unfavorited
    } else {
      await ctx.db.insert("favorites", {
        userId,
        recipeId: args.recipeId,
      });
      return true; // favorited
    }
  },
});

/**
 * Add a review for a recipe
 */
export const addReview = mutation({
  args: {
    recipeId: v.id("recipes"),
    rating: v.number(),
    comment: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    if (args.rating < 1 || args.rating > 5) {
      throw new Error("Rating must be between 1 and 5");
    }

    // Check if user already reviewed this recipe
    const existing = await ctx.db
      .query("reviews")
      .withIndex("by_recipe_and_user", (q) => 
        q.eq("recipeId", args.recipeId).eq("userId", userId)
      )
      .first();

    if (existing) {
      // Update existing review
      await ctx.db.patch(existing._id, {
        rating: args.rating,
        comment: args.comment,
      });
      return existing._id;
    } else {
      // Create new review
      const reviewId = await ctx.db.insert("reviews", {
        recipeId: args.recipeId,
        userId,
        rating: args.rating,
        comment: args.comment,
      });
      return reviewId;
    }
  },
});

/**
 * Create a chef profile
 */
export const createChefProfile = mutation({
  args: {
    displayName: v.string(),
    bio: v.optional(v.string()),
    cuisines: v.array(v.string()),
    profileImage: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    // Check if user already has a chef profile
    const existing = await ctx.db
      .query("chefs")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (existing) {
      throw new Error("User already has a chef profile");
    }

    const chefId = await ctx.db.insert("chefs", {
      userId,
      displayName: args.displayName,
      bio: args.bio,
      cuisines: args.cuisines,
      profileImage: args.profileImage,
    });

    return chefId;
  },
});

/**
 * Generate upload URL for recipe images
 */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in to upload images");
    }
    
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Internal query to get file metadata from system table
 */
export const getFileMetadata = internalQuery({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    return await ctx.db.system.get(args.storageId);
  },
});
