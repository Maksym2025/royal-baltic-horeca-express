import { LiveCommerce } from "@/components/live-commerce";
export default function Checkout(){return <LiveCommerce googleEnabled={Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)} authCallback="/checkout"/>;}
