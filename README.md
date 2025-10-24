You are assisting in building a React Native mobile app called **Pulse** — a private, real-time photo-sharing app for **exactly two connected users** (like Locket Widget). The app uses:

- **Frontend**: React Native (TypeScript)
- **Face detection**: `@react-native-ml-kit/face-detection`
- **Backend**: Supabase (Auth, PostgreSQL, Storage, Realtime)
- **Camera**: `react-native-vision-camera` (or compatible)
- **Image export**: `react-native-view-shot`
- **Local storage**: AsyncStorage

---

### ✅ Core Features to Implement

1. **User Authentication**
   - Email/password login via Supabase Auth
   - Auto-create `profiles` row on first sign-in

2. **1:1 Pairing System**
   - User enters friend’s email → sends connection request
   - Connection stored in `connections` table (`user1_id`, `user2_id`, `status: 'pending'|'active'`)
   - Both users must confirm → status becomes `'active'`
   - Only **one active connection allowed per user**

3. **Moment Capture Flow**
   - Open camera preview
   - Use `@react-native-ml-kit/face-detection` to detect face
   - Auto-center face in preview (use `boundingBox`)
   - Allow user to select an **overlay frame** (static SVG/PNG)
   - Optional: select a **mood** (string: 'happy', 'chill', 'excited', etc.)
   - On capture:
     - Use `react-native-view-shot` to export final image (camera + overlay)
     - Upload image to Supabase Storage bucket `moments` (path: `moments/{uuid}.jpg`)
     - Insert record into `moments` table:
       ```ts
       {
         sender_id: currentUser.id,
         receiver_id: connectedFriend.id,
         image_path: "moments/xyz.jpg",
         mood: "happy",
         created_at: now()
       }
       ```

4. **Realtime Moment Display**
   - Subscribe to Supabase Realtime on `moments` table
     - Filter: `receiver_id = eq.{currentUserId}`
   - On new moment:
     - Fetch public URL from Storage
     - Display full-screen image + mood on Home screen
     - Save to `AsyncStorage` as `{ latestMoment: { imageUrl, mood, senderId } }` (for widget)

5. **Home Screen UI**
   - Show latest received moment (full screen)
   - Show mood as emoji below image
   - Floating camera button to trigger capture flow
   - Settings icon to view/unpair connection

6. **Security**
   - All tables and Storage bucket have **Row Level Security (RLS) enabled**
   - Policies ensure:
     - Users can only insert moments to active connections
     - Users can only read moments where they are `receiver_id`
     - Storage files are only accessible by sender/receiver

---

### 🗃️ Supabase Schema (PostgreSQL)

```sql
-- profiles
id UUID (PK, references auth.users)
email TEXT

-- connections
id UUID
user1_id UUID
user2_id UUID
status TEXT -- 'pending' or 'active'
created_at TIMESTAMPTZ

-- moments
id UUID
sender_id UUID
receiver_id UUID
image_path TEXT
mood TEXT
created_at TIMESTAMPTZ DEFAULT now()

Storage bucket: moments (private, RLS-controlled)

 Tech Constraints
Do NOT implement feeds, likes, or multiple friends
Do NOT use Firebase — only Supabase
Widget support is future phase — focus on in-app display first
Always assume exactly one active connection
Use TypeScript interfaces for all data models