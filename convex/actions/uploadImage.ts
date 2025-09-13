"use node";

import { action } from "../_generated/server";
import { v } from "convex/values";
import { internal } from "../_generated/api";

/**
 * Server-side image upload action (alternative to client-side upload)
 * This demonstrates storage.store() usage for programmatic uploads
 */
export const uploadImageFromUrl = action({
  args: {
    imageUrl: v.string(),
    filename: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      // Fetch image from URL
      const response = await fetch(args.imageUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.statusText}`);
      }

      const blob = await response.blob();
      
      // Store in Convex storage
      const storageId = await ctx.storage.store(blob);
      
      return storageId;
    } catch (error) {
      throw new Error(`Upload failed: ${error}`);
    }
  },
});

/**
 * Process and store uploaded image with validation
 */
export const processUploadedImage = action({
  args: {
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    // Get file metadata to validate
    const file = await ctx.runQuery(internal.functions.mutations.getFileMetadata, {
      storageId: args.storageId,
    });
    if (!file) {
      throw new Error("File not found");
    }

    // Validate file type
    if (!file.contentType?.startsWith("image/")) {
      throw new Error("File must be an image");
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Image must be smaller than 5MB");
    }

    return args.storageId;
  },
});


