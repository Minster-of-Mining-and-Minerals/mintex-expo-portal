"use client";

import { Provider } from "react-redux";
import { store } from "../redux/store";
import { BrandingProvider } from "./BrandingProvider";

export default function Providers({ children }: { children: React.ReactNode }) {
    return (
        <Provider store={store}>
            <BrandingProvider>{children}</BrandingProvider>
        </Provider>
    );
}