import { Link } from "react-router-dom";

import { useEffect } from "react";
import PageLayout from "@/components/layout/PageLayout";
import { BlogList } from "@/components/blog/BlogList";
import { usePageMeta } from "@/hooks/usePageMeta";

const Blog = () => {
  usePageMeta({ title: "Blog: Fish Farming, Nutrition & Recipes", description: "News, recipes and insights on sustainable fish farming, aquaculture and nutrition from Lake Victoria Aquaculture in Kenya." });
  // Scroll to top on page load
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <PageLayout>
      {/* Hero section */}
      <div className="bg-gradient-to-r from-aqua-800 to-lake-600 text-white py-24">
        <div className="container text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Our Blog</h1>
          <p className="text-lg md:text-xl max-w-3xl mx-auto text-aqua-50">
            Discover delicious recipes, cooking tips and stories 
          </p>
        </div>
      </div>

      {/* Blog content */}
      <div className="container pt-12">
        <div className="mx-auto max-w-3xl text-center text-gray-700 leading-relaxed space-y-3">
          <p>
            Stories from our fish farm on Lake Victoria: how we raise tilapia sustainably, what goes into a healthy diet, and
            simple ways to cook fish, chicken and eggs at home. We write for families and for the restaurants and hotels we
            supply.
          </p>
          <p>
            Looking for fish today? Read{" "}
            <Link to="/fresh-fish-nairobi" className="text-lake-700 underline">
              where to buy fresh fish in Nairobi
            </Link>{" "}
            or go straight to the{" "}
            <Link to="/shop" className="text-lake-700 underline">
              shop
            </Link>
            .
          </p>
        </div>
      </div>
      <div className="container py-16">
        <BlogList />
      </div>
    </PageLayout>
  );
};

export default Blog;
