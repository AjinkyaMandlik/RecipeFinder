import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  chefs: defineTable({
    userId: v.id("users"),
    displayName: v.string(),
    bio: v.optional(v.string()),
    profileImage: v.optional(v.id("_storage")),
    cuisines: v.array(v.string()),
  }).index("by_user", ["userId"]),

  recipes: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    ingredients: v.array(v.object({
      name: v.string(),
      qty: v.optional(v.string()),
    })),
    ingredientsText: v.string(), // Combined text for search
    steps: v.array(v.string()),
    cookTimeMinutes: v.optional(v.number()),
    servings: v.optional(v.number()),
    dietTags: v.array(v.string()), // vegetarian, vegan, gluten-free, etc.
    tags: v.array(v.string()), // breakfast, dinner, dessert, etc.
    authorId: v.id("users"),
    chefId: v.optional(v.id("chefs")),
    imageId: v.optional(v.id("_storage")),
  })
    .index("by_author", ["authorId"])
    .index("by_chef", ["chefId"])
    .index("by_diet_tags", ["dietTags"])
    .index("by_tags", ["tags"])
    .searchIndex("search_title", {
      searchField: "title",
    })
    .searchIndex("search_ingredients", {
      searchField: "ingredientsText",
    }),

  reviews: defineTable({
    recipeId: v.id("recipes"),
    userId: v.id("users"),
    rating: v.number(), // 1-5 stars
    comment: v.optional(v.string()),
  })
    .index("by_recipe", ["recipeId"])
    .index("by_user", ["userId"])
    .index("by_recipe_and_user", ["recipeId", "userId"]),

  favorites: defineTable({
    userId: v.id("users"),
    recipeId: v.id("recipes"),
  })
    .index("by_user", ["userId"])
    .index("by_recipe", ["recipeId"])
    .index("by_user_and_recipe", ["userId", "recipeId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
