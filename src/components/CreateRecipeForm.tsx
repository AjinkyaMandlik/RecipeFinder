import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface Ingredient {
  name: string;
  qty?: string;
}

export function CreateRecipeForm({ onSuccess }: { onSuccess?: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [ingredients, setIngredients] = useState<Ingredient[]>([{ name: "", qty: "" }]);
  const [steps, setSteps] = useState<string[]>([""]);
  const [cookTime, setCookTime] = useState("");
  const [servings, setServings] = useState("");
  const [dietTags, setDietTags] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const generateUploadUrl = useMutation(api.functions.mutations.generateUploadUrl);
  const createRecipe = useMutation(api.functions.mutations.createRecipe);

  const addIngredient = () => {
    setIngredients([...ingredients, { name: "", qty: "" }]);
  };

  const updateIngredient = (index: number, field: keyof Ingredient, value: string) => {
    const updated = [...ingredients];
    updated[index] = { ...updated[index], [field]: value };
    setIngredients(updated);
  };

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const addStep = () => {
    setSteps([...steps, ""]);
  };

  const updateStep = (index: number, value: string) => {
    const updated = [...steps];
    updated[index] = value;
    setSteps(updated);
  };

  const removeStep = (index: number) => {
    setSteps(steps.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Recipe title is required");
      return;
    }

    setIsSubmitting(true);
    try {
      let imageId = undefined;

      // Upload image if selected
      if (selectedImage) {
        const uploadUrl = await generateUploadUrl();
        const uploadResult = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": selectedImage.type },
          body: selectedImage,
        });

        if (!uploadResult.ok) {
          throw new Error("Failed to upload image");
        }

        const { storageId } = await uploadResult.json();
        imageId = storageId;
      }

      // Create recipe
      await createRecipe({
        title: title.trim(),
        description: description.trim() || undefined,
        ingredients: ingredients.filter(ing => ing.name.trim()),
        steps: steps.filter(step => step.trim()),
        cookTimeMinutes: cookTime ? parseInt(cookTime) : undefined,
        servings: servings ? parseInt(servings) : undefined,
        dietTags,
        tags,
        imageId,
      });

      toast.success("Recipe created successfully!");
      
      // Reset form
      setTitle("");
      setDescription("");
      setIngredients([{ name: "", qty: "" }]);
      setSteps([""]);
      setCookTime("");
      setServings("");
      setDietTags([]);
      setTags([]);
      setSelectedImage(null);
      
      onSuccess?.();
    } catch (error) {
      toast.error(`Failed to create recipe: ${error}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const commonDietTags = ["vegetarian", "vegan", "gluten-free", "dairy-free", "keto", "paleo"];
  const commonTags = ["breakfast", "lunch", "dinner", "dessert", "snack", "appetizer"];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-lg shadow">
      <h2 className="text-2xl font-bold text-gray-900">Create New Recipe</h2>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Recipe Title *
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Recipe Image
        </label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setSelectedImage(e.target.files?.[0] || null)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Ingredients
        </label>
        {ingredients.map((ingredient, index) => (
          <div key={index} className="flex gap-2 mb-2">
            <input
              type="text"
              placeholder="Ingredient name"
              value={ingredient.name}
              onChange={(e) => updateIngredient(index, "name", e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="Quantity"
              value={ingredient.qty || ""}
              onChange={(e) => updateIngredient(index, "qty", e.target.value)}
              className="w-24 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={() => removeIngredient(index)}
              className="px-3 py-2 text-red-600 hover:text-red-800"
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addIngredient}
          className="text-blue-600 hover:text-blue-800 text-sm"
        >
          + Add Ingredient
        </button>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Cooking Steps
        </label>
        {steps.map((step, index) => (
          <div key={index} className="flex gap-2 mb-2">
            <span className="px-3 py-2 bg-gray-100 rounded-md text-sm font-medium">
              {index + 1}
            </span>
            <textarea
              value={step}
              onChange={(e) => updateStep(index, e.target.value)}
              placeholder="Describe this step..."
              rows={2}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={() => removeStep(index)}
              className="px-3 py-2 text-red-600 hover:text-red-800"
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addStep}
          className="text-blue-600 hover:text-blue-800 text-sm"
        >
          + Add Step
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Cook Time (minutes)
          </label>
          <input
            type="number"
            value={cookTime}
            onChange={(e) => setCookTime(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Servings
          </label>
          <input
            type="number"
            value={servings}
            onChange={(e) => setServings(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Diet Tags
        </label>
        <div className="flex flex-wrap gap-2">
          {commonDietTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                if (dietTags.includes(tag)) {
                  setDietTags(dietTags.filter(t => t !== tag));
                } else {
                  setDietTags([...dietTags, tag]);
                }
              }}
              className={`px-3 py-1 rounded-full text-sm ${
                dietTags.includes(tag)
                  ? "bg-green-500 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Category Tags
        </label>
        <div className="flex flex-wrap gap-2">
          {commonTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                if (tags.includes(tag)) {
                  setTags(tags.filter(t => t !== tag));
                } else {
                  setTags([...tags, tag]);
                }
              }}
              className={`px-3 py-1 rounded-full text-sm ${
                tags.includes(tag)
                  ? "bg-blue-500 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting || !title.trim()}
        className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isSubmitting ? "Creating..." : "Create Recipe"}
      </button>
    </form>
  );
}
