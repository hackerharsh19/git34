# **App Name**: Organizational Intelligence

## Core Features:

- User Authentication: Secure login system with predefined 'admin' and 'user' roles, redirecting users to their respective dashboards upon successful authentication.
- Admin Data Upload: Admins can upload CSV or JSON data files via a dedicated dashboard. The system processes these files, converts CSV to JSON if necessary, and stores the data in memory for subsequent AI querying.
- Natural Language Query Interface: Users can interact with organizational data through a chat-like UI, submitting natural language questions in an input box to receive AI-generated answers.
- Intelligent Data Extraction Tool: Leveraging the in-memory data, the AI tool processes user queries, extracts relevant information by matching keywords (e.g., employee names), and prepares it for AI interpretation.
- AI-Powered Response Generation: Integrated with OpenAI's gpt-4o-mini, the system uses extracted data and a custom system prompt to generate professional and clear natural language answers to user queries.
- API Endpoints: Robust backend APIs for user login (/login), admin file upload (/upload), and user natural language queries (/ask), ensuring seamless communication between frontend and AI/data processing.

## Style Guidelines:

- Primary interactive color: A professional and composed blue (#2D6CC9), reflecting clarity and trust, suitable for accents, buttons, and key interactive elements on a light background.
- Background color: A very light, desaturated grey-blue (#EBF1F6), providing a clean, airy canvas that enhances readability and maintains a modern, corporate aesthetic.
- Accent color: A vibrant, yet sophisticated blue-green (#0A8BAF), used judiciously for highlight states, small graphical elements, or secondary calls-to-action to provide visual interest and hierarchy.
- Primary font: 'Inter' (sans-serif), chosen for its modern, clean lines, and excellent readability across various text sizes, ensuring a consistent and professional look for all content, including headlines and body text.
- Login page features a clean, centrally aligned form. Admin dashboard provides a straightforward upload panel. Chat interface utilizes a scrollable window with distinct chat bubbles for user inputs and AI responses.
- Subtle animation for a 'Thinking...' loading indicator within the chat interface, providing immediate feedback to the user while waiting for AI responses.