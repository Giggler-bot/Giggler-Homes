import { useMutation } from "@tanstack/react-query";

import { authApi } from "./auth.api";
import { useAuthStore } from "../../stores/auth.store";

export function useLogin() {
    const setAuth = useAuthStore((state) => state.setAuth)

    return useMutation({
        mutationFn: authApi.login,

        onSuccess: (response) => {
            setAuth(
                response.data.accessToken,
                response.data.user,
            )
        },
    })
}

export function useRegister() {
    return useMutation({
        mutationFn: authApi.register,
    })
}