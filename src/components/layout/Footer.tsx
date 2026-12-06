import { Link } from "react-router-dom";
import { Facebook, Instagram, Twitter, Mail, Phone } from "lucide-react";
import { NewsletterForm } from "@/components/newsletter/NewsletterForm";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const Footer = () => {
  const { data: pages } = useQuery({
    queryKey: ['published-pages'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('page_content')
        .select('slug, title')
        .eq('published', true)
        .order('title');
      
      if (error) throw error;
      return data || [];
    }
  });

  return (
    <footer className="bg-aqua-950 text-white">
      <div className="container py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <img 
              src="/lovable-uploads/LVAL-LOGO.jpg" 
              alt="Lake Victoria Aquaculture Logo" 
              className="h-16 w-auto mb-4"
            />
            <p className="text-xl font-bold mb-4">Lake Victoria Aquaculture</p>
            <p className="text-gray-300 mb-4">
              Ocean of Quality
            </p>
            <div className="flex space-x-4">
              <Link to="https://www.facebook.com/15oCbzWVaL/" className="text-gray-300 hover:text-white" target="blank">
                <Facebook size={20} />
              </Link>
              <Link to="https://www.instagram.com/lakevictoriaaquaculture" className="text-gray-300 hover:text-white" target="blank">
                <Instagram size={20} />
              </Link>
              <Link to="#" className="text-gray-300 hover:text-white" target="blank">
                <Twitter size={20} />
              </Link>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold mb-4">Quick Links</h2>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-gray-300 hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/shop" className="text-gray-300 hover:text-white">
                  Shop
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-gray-300 hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/blog" className="text-gray-300 hover:text-white">
                  Blog
                </Link>
              </li>
              <li>
                <Link to="/fresh-fish-nairobi" className="text-gray-300 hover:text-white">
                  Fresh Fish in Nairobi
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-gray-300 hover:text-white">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-semibold mb-4">Customer Service</h2>
            <ul className="space-y-2">
              {pages && pages.length > 0 ? (
                pages.map((page) => (
                  <li key={page.slug}>
                    <Link to={`/${page.slug}`} className="text-gray-300 hover:text-white">
                      {page.title}
                    </Link>
                  </li>
                ))
              ) : (
                <li className="text-gray-400 text-sm">No pages available</li>
              )}
            </ul>
          </div>

          <div>
            <NewsletterForm />
            <div className="mt-6">
              <h2 className="text-lg font-semibold mb-2">Contact Us</h2>
              <div className="space-y-3">
                <p className="flex items-center text-gray-300">
                  <Mail size={16} className="mr-2" />
                  Sales@lakevictoria.co.ke
                </p>
                <p className="flex items-center text-gray-300">
                  <Phone size={16} className="mr-2" />
                  +254 782 991 996
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-6 text-center text-gray-400 text-sm">
          <p>&copy; {new Date().getFullYear()} Lake Victoria Aquaculture. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
