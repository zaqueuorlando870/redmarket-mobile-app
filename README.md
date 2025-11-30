# ReD Market On - Mobile App

A modern cross-platform e-commerce mobile application built with React Native and Expo, featuring a full shopping experience with product browsing, cart management, and user authentication.

## About the Project

ReD Market On is a feature-rich mobile app that provides users with a seamless shopping experience. The app includes product discovery through categories and brands, advanced search functionality, user account management, and a complete checkout process.

## Tech Stack

- **Framework**: [Expo](https://expo.dev/) 54.0.25
- **Language**: TypeScript 5.9.2
- **Runtime**: React Native 0.81.4
- **UI Library**: React 19.1.0
- **Navigation**: Expo Router 6.0.8
- **State Management**: React Context API
- **Backend**: Supabase 2.58.0
- **UI Components**: Lucide React Native Icons & Lucide Lab

## Features

### Shopping
- 🛍️ Browse products by category or brand
- 🔍 Advanced product search functionality
- 📦 Detailed product information pages
- ⭐ Product catalog with multiple view options

### Cart & Checkout
- 🛒 Add/remove items from cart
- 💳 Secure checkout process
- 📍 Multiple shipping address management

### User Management
- 👤 User registration and login
- 🔐 Secure authentication with password management
- 📝 Profile editing and management
- 🔑 Password reset functionality
- 📋 Order history and tracking

### Other Features
- 🎨 Category pills and product cards
- 🖼️ Banner carousel for promotions
- 💬 In-app support system
- 📱 Responsive design for tablets and phones
- 🌓 Automatic light/dark mode support

## Project Structure

```
redmarket-app-mobile/
├── app/                          # App routes and pages
│   ├── (tabs)/                   # Tab-based navigation
│   │   ├── index.tsx            # Home page
│   │   ├── categories.tsx        # Categories listing
│   │   ├── cart.tsx             # Shopping cart
│   │   ├── shop-hub.tsx         # Shop hub page
│   │   ├── search.tsx           # Search page
│   │   ├── account.tsx          # Account page
│   │   └── product/             # Product details
│   ├── auth/                     # Authentication screens
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── forgot-password.tsx
│   ├── account/                  # Account management
│   │   ├── orders.tsx
│   │   ├── addresses.tsx
│   │   ├── edit-profile.tsx
│   │   ├── change-password.tsx
│   │   └── support.tsx
│   ├── category/                 # Category pages
│   ├── brand/                    # Brand pages
│   ├── product/                  # Product pages
│   ├── shop-hub/                 # Shop hub pages
│   ├── checkout.tsx              # Checkout page
│   └── _layout.tsx               # Root layout
├── components/                   # Reusable components
│   ├── BannerCarousel.tsx
│   ├── CategoryPill.tsx
│   ├── ProductCard.tsx
│   ├── SearchBar.tsx
│   └── SectionHeader.tsx
├── context/                      # Context API
│   ├── AuthContext.tsx
│   └── CartContext.tsx
├── hooks/                        # Custom hooks
│   └── useFrameworkReady.ts
├── lib/                          # Utility libraries
│   └── api.ts
├── assets/                       # Static assets
│   └── images/
├── app.json                      # Expo configuration
├── package.json                  # Dependencies
└── tsconfig.json                 # TypeScript configuration
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm or yarn
- Expo CLI: `npm install -g expo-cli`
- iOS Simulator (Mac) or Android Emulator
- Expo Go app (for testing on physical device)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd redmarket-app-mobile
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Set up environment variables**
   - Create a `.env` file in the root directory
   - Add your Supabase credentials and API configuration

### Development

**Start the development server:**
```bash
npm run dev
```

The Expo development server will start and display a QR code. You can:
- Scan the QR code with Expo Go app on your phone
- Press `i` to open iOS Simulator
- Press `a` to open Android Emulator
- Press `w` to open web version

**Other useful commands:**
```bash
# Type checking
npm run typecheck

# Linting
npm run lint

# Build for web
npm run build:web
```

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start the Expo development server |
| `npm run build:web` | Build web version for production |
| `npm run lint` | Run ESLint to check code quality |
| `npm run typecheck` | Run TypeScript type checking |

## Key Dependencies

### UI & Navigation
- `expo-router` - File-based routing
- `@react-navigation/*` - Native navigation
- `lucide-react-native` - Icon library
- `expo-blur` - Blur effect components

### State Management & Data
- `@supabase/supabase-js` - Backend and authentication
- React Context API - Local state management

### Device Features
- `expo-camera` - Camera access
- `expo-image-picker` - Image selection
- `expo-haptics` - Haptic feedback
- `expo-clipboard` - Clipboard access
- `expo-secure-store` - Secure storage

### UI Enhancements
- `expo-linear-gradient` - Gradient backgrounds
- `react-native-gesture-handler` - Gesture recognition
- `react-native-reanimated` - Animations

## Authentication

The app uses Supabase for authentication. Users can:
- Register with email and password
- Login securely
- Reset forgotten passwords
- Manage their profile and security settings

## API Integration

The app connects to a backend API configured in `lib/api.ts`. All API calls go through this centralized module for:
- Product data fetching
- User authentication
- Order management
- Shopping cart operations

## Development Notes

### Type Safety
The project uses TypeScript with strict type checking enabled. Run `npm run typecheck` regularly during development.

### File-Based Routing
This project uses Expo Router for file-based routing. Each file in the `app/` directory automatically becomes a route.

### Context API
- `AuthContext` - Manages authentication state
- `CartContext` - Manages shopping cart state

## Building for Production

### iOS
```bash
expo build:ios
```

### Android
```bash
expo build:android
```

### Web
```bash
npm run build:web
```

## Troubleshooting

**Port already in use:**
```bash
npm run dev -- --clear
```

**Dependencies issues:**
```bash
rm -rf node_modules package-lock.json
npm install
```

**TypeScript errors:**
```bash
npm run typecheck
```

## License

This project is private and proprietary to ReD Market On.

## Support

For support, please contact the development team or use the in-app support feature.

---

**Version**: 1.0.0  
**Last Updated**: November 2025
