import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import PageLayout from "@/components/layout/PageLayout";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { usePageMeta } from "@/hooks/usePageMeta";

/**
 * /fresh-fish-nairobi: where to buy fresh fish in Nairobi, answered for people who search for
 * it (and ask AI assistants). The fish on sale, their prices and the delivery zones are read
 * from the database, so the page never quotes a price or a zone the shop has since changed.
 */
const FreshFishNairobi = () => {
  usePageMeta({
    title: "Where to Buy Fresh Fish in Nairobi",
    description:
      "Fresh Lake Victoria tilapia and Nile perch delivered across Nairobi from Nairobi West, plus Nairobi's fish markets and how to tell fish is fresh.",
  });

  const { data, isLoading } = useQuery({
    queryKey: ["fresh-fish-nairobi"],
    queryFn: async () => {
      const [fish, zones] = await Promise.all([
        supabase.from("products").select("id, name, price, description").eq("category", "fish").is("deleted_at", null).order("price"),
        supabase.from("delivery_zones").select("name, max_distance_km, estimated_time_mins").eq("is_active", true).order("max_distance_km"),
      ]);
      if (fish.error) throw fish.error;
      return { fish: fish.data ?? [], zones: zones.data ?? [] };
    },
  });

  const farthest = data?.zones.at(-1);

  return (
    <PageLayout>
      <div className="bg-gradient-to-r from-aqua-800 to-lake-600 text-white py-20">
        <div className="container max-w-4xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Where to Buy Fresh Fish in Nairobi</h1>
          <p className="text-lg md:text-xl text-aqua-50">
            Lake Victoria tilapia and Nile perch, delivered to your door, and the city's best-known fish markets.
          </p>
        </div>
      </div>

      <article className="container max-w-3xl py-12 space-y-10 text-gray-700 leading-relaxed">
        <p className="text-xl text-gray-800 border-l-4 border-lake-600 pl-5">
          Order fresh fish online from Lake Victoria Aquaculture and we deliver it across Nairobi from our base at Kogo Star
          Plaza, Nairobi West. We sell whole tilapia, tilapia fillets and Nile perch fillets from Lake Victoria, packed
          chilled. If you would rather choose your fish in person, Nairobi's biggest fish markets are Gikomba and City
          Market.
        </p>

        <section>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">Fresh fish we deliver</h2>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : data?.fish.length ? (
            <ul className="divide-y rounded-lg border">
              {data.fish.map((item) => (
                <li key={item.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 p-4">
                  <span>
                    <span className="block font-semibold text-gray-900">{item.name}</span>
                    {item.description && <span className="text-sm text-gray-600">{item.description}</span>}
                  </span>
                  <span className="font-medium text-gray-900 whitespace-nowrap">KES {Number(item.price).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Our fish is restocked often: see what is available today in the shop.</p>
          )}
          <Link
            to="/shop"
            className="mt-5 inline-block rounded-md bg-lake-600 px-5 py-3 font-medium text-white hover:bg-lake-700"
          >
            Order fish online
          </Link>
        </section>

        <section>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">Delivery across Nairobi</h2>
          <p className="mb-4">
            We deliver from Nairobi West. The delivery fee depends on how far you are, and is shown at checkout before you
            pay.{farthest ? ` We cover addresses up to ${farthest.max_distance_km} km away.` : ""} Typical delivery times
            after dispatch:
          </p>
          {isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <ul className="list-disc pl-6 space-y-1">
              {data?.zones.map((zone) => (
                <li key={zone.name}>
                  Within {zone.max_distance_km} km: about {zone.estimated_time_mins} minutes
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4">
            Fish is packed in insulated containers with ice packs. See our{" "}
            <Link to="/shipping" className="text-lake-700 underline">
              shipping policy
            </Link>{" "}
            for delivery days and cut-off times.
          </p>
        </section>

        <section>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">Nairobi's fish markets</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              <strong className="text-gray-900">Gikomba Market</strong>, east of the CBD, is the city's largest open-air market,
              with a big fish section selling tilapia, Nile perch and omena from Lake Victoria. Go early for the best choice.
            </li>
            <li>
              <strong className="text-gray-900">City Market</strong>, in the CBD off Muindi Mbingu Street, has long-established
              fish and meat stalls under one roof.
            </li>
            <li>
              <strong className="text-gray-900">Supermarkets</strong> across the city sell fish chilled or frozen, usually
              filleted and packed.
            </li>
          </ul>
          <p className="mt-4">
            Markets suit buyers who want to pick their fish and bargain. Delivery saves the trip and the traffic, and the fish
            stays chilled, packed with ice, all the way to your kitchen.
          </p>
        </section>

        <section>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">How to tell fish is fresh</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>Clear, bright eyes that bulge slightly. Cloudy or sunken eyes mean old fish.</li>
            <li>Bright red or pink gills, not brown or grey.</li>
            <li>Firm flesh that springs back when pressed.</li>
            <li>A clean, mild smell of fresh water. A sour or strong &quot;fishy&quot; smell is a warning.</li>
            <li>Shiny skin, with scales that hold firm.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">Storing and cooking it</h2>
          <p className="mb-3">
            Keep fresh fish in the coldest part of the fridge and cook it within a day or two, or freeze it on the day it
            arrives. Thaw frozen fish in the fridge overnight, not on the counter.
          </p>
          <p>
            Whole tilapia is at its best fried or wet-fried in a tomato and onion sauce, the way it is served around the lake,
            with ugali and greens. Fillets cook in minutes on a hot pan or grill. More ideas on our{" "}
            <Link to="/blog" className="text-lake-700 underline">
              blog
            </Link>
            .
          </p>
        </section>
      </article>
    </PageLayout>
  );
};

export default FreshFishNairobi;
