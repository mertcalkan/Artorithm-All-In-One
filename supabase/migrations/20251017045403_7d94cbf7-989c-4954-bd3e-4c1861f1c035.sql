-- Create blog_posts table
CREATE TABLE public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_tr TEXT NOT NULL,
  title_en TEXT NOT NULL,
  excerpt_tr TEXT NOT NULL,
  excerpt_en TEXT NOT NULL,
  content_tr TEXT NOT NULL,
  content_en TEXT NOT NULL,
  image TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  author_id UUID REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Enable RLS on blog_posts
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

-- Public can read all blog posts
CREATE POLICY "Anyone can view blog posts"
  ON public.blog_posts
  FOR SELECT
  USING (true);

-- Create user roles enum
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Users can view their own roles
CREATE POLICY "Users can view own roles"
  ON public.user_roles
  FOR SELECT
  USING (auth.uid() = user_id);

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Only admins can create blog posts
CREATE POLICY "Admins can create blog posts"
  ON public.blog_posts
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Only admins can update blog posts
CREATE POLICY "Admins can update blog posts"
  ON public.blog_posts
  FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Only admins can delete blog posts
CREATE POLICY "Admins can delete blog posts"
  ON public.blog_posts
  FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for blog_posts updated_at
CREATE TRIGGER update_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default blog posts
INSERT INTO public.blog_posts (title_tr, title_en, excerpt_tr, excerpt_en, content_tr, content_en, image, slug) VALUES
(
  'Oyunlarla Öğrenmek mi? Neden Önemli!',
  'Learning Through Games? Why It Matters!',
  'Çocuklarınız için oyunların keyfini keşfedin!',
  'Discover the joy of games for your children!',
  'Oyunlar, çocukların öğrenme sürecinde kritik bir rol oynar. Araştırmalar, oyun tabanlı öğrenmenin çocukların problem çözme becerilerini geliştirdiğini, yaratıcılıklarını artırdığını ve sosyal becerilerini güçlendirdiğini göstermektedir.

Çocuklar oyun oynarken, gerçek hayat durumlarını simüle eder ve farklı senaryolar deneyimlerler. Bu süreç, onların dünyayı anlamalarına ve yeni beceriler kazanmalarına yardımcı olur.',
  'Games play a critical role in children''s learning process. Research shows that game-based learning improves children''s problem-solving skills, increases their creativity, and strengthens their social skills.

While playing games, children simulate real-life situations and experience different scenarios. This process helps them understand the world and acquire new skills.',
  'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=800&h=400&fit=crop',
  'learning-through-games'
),
(
  'Çocuklarınız İçin Denemeniz Gereken 10 Eğitici Oyun Fikri!',
  '10 Educational Game Ideas You Should Try for Your Children!',
  'Çocuklarınızla öğrenmek için 10 harika fikir!',
  '10 amazing ideas to learn with your children!',
  'Eğitici oyunlar, öğrenmeyi eğlenceli hale getirmenin harika bir yoludur. İşte çocuklarınızla deneyebileceğiniz 10 harika eğitici oyun fikri:

1. Sayı Avı: Evde veya bahçede sayıları gizleyin
2. Renk Eşleştirme: Farklı renkteki nesneleri gruplandırın
3. Hikaye Oluşturma: Kartlarla yaratıcı hikayeler yaratın
4. Şekil Tanıma: Çeşitli şekilleri bulun ve adlandırın
5. Hafıza Oyunu: Eşleştirme kartları ile hafızayı güçlendirin',
  'Educational games are a great way to make learning fun. Here are 10 great educational game ideas you can try with your children:

1. Number Hunt: Hide numbers around the house or garden
2. Color Matching: Group objects of different colors
3. Story Creation: Create creative stories with cards
4. Shape Recognition: Find and name various shapes
5. Memory Game: Strengthen memory with matching cards',
  'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&h=400&fit=crop',
  '10-educational-game-ideas'
),
(
  'Evde Yapabileceğiniz Eğlenceli Çocuk Aktiviteleri',
  'Fun Children''s Activities You Can Do at Home',
  'İşte evde çocuklarınızla yapabileceğiniz bazı eğlenceli aktiviteler.',
  'Here are some fun activities you can do at home with your children.',
  'Evde vakit geçirmek sıkıcı olmak zorunda değil! Çocuklarınızla yapabileceğiniz birçok eğlenceli ve eğitici aktivite var.

El İşleri ve Sanat: Boyama, kesme, yapıştırma aktiviteleri çocukların motor becerilerini geliştirir.

Bilim Deneyleri: Basit bilim deneyleri merakı artırır ve öğrenmeyi eğlenceli hale getirir.

Müzik ve Dans: Ritim ve melodi çocukların duygusal gelişimini destekler.',
  'Spending time at home doesn''t have to be boring! There are many fun and educational activities you can do with your children.

Crafts and Art: Painting, cutting, and pasting activities develop children''s motor skills.

Science Experiments: Simple science experiments increase curiosity and make learning fun.

Music and Dance: Rhythm and melody support children''s emotional development.',
  'https://images.unsplash.com/photo-1596464716127-f2a82984de30?w=800&h=400&fit=crop',
  'fun-activities-at-home'
);