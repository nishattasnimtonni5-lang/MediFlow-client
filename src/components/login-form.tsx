"use client"

import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"
import { cn } from "cn"
import { useState } from "react"
import {
  DASHBOARD_ROLE_LABELS,
  isDashboardRole,
  type DashboardRole,
} from "@/lib/dashboard"


export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter()
  const [role, setRole] = useState<DashboardRole>("patient")
  const [errorMessage, setErrorMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)

  const handleGoogleSignIn = async () => {
    setErrorMessage("")
    setIsGoogleLoading(true)
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      })
    } catch {
      setErrorMessage("Google sign-in failed. Please try again.")
      setIsGoogleLoading(false)
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage("")

    const formdata = new FormData(event.currentTarget)
    const email = (
      (formdata.get("email") || formdata.get("adminemail")) as string
    )?.trim()
    const password = formdata.get("password") as string

    setIsLoading(true)

    try {
      const { error } = await authClient.signIn.email({
        email,
        password,
      })

      if (error) {
        setErrorMessage(error.message || "Invalid email or password")
        return
      }

      const { data: session, error: sessionError } =
        await authClient.getSession()
      const actualRole = (
        session?.user as { role?: unknown } | undefined
      )?.role

      if (sessionError || !session || !isDashboardRole(actualRole)) {
        const { error: signOutError } = await authClient.signOut()
        setErrorMessage(
          signOutError
            ? "Unable to verify your account type or end the session. Please try again."
            : "Unable to verify your account type. Please sign in again.",
        )
        return
      }

      if (actualRole !== role) {
        const { error: signOutError } = await authClient.signOut()
        const roleMismatchMessage = `These credentials belong to a ${DASHBOARD_ROLE_LABELS[actualRole]} account. Select that account type to sign in.`
        setErrorMessage(
          signOutError
            ? `${roleMismatchMessage} The session could not be closed; please sign out before continuing.`
            : roleMismatchMessage,
        )
        return
      }

      router.push("/")
      router.refresh()
    } catch (error) {
      console.error("Login error:", error)
      setErrorMessage("Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }
  
  return (
   
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>Login to your account</CardTitle>
          <CardDescription>
            Enter your email below to login to your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <FieldGroup>
             <RadioGroup
  value={role}
  onValueChange={(value) => {
    if (isDashboardRole(value)) {
      setRole(value)
    }
    setErrorMessage("")
  }}
  className="flex gap-4"
>
  
  <div className="flex items-center gap-3">
    <RadioGroupItem value="patient" id="patient" />
     <Label htmlFor="patient">Patient</Label>
    
    <RadioGroupItem value="doctor" id="doctor" />
     <Label htmlFor="doctor">Doctor</Label>
     
    <RadioGroupItem value="admin" id="admin" />
    <Label htmlFor="admin">Admin</Label>
  </div>
</RadioGroup>
              {role === "patient" && (
  <>
    

    <Field>
      <FieldLabel htmlFor="email">Email</FieldLabel>
      <Input id="email" name="email" type="email" required />
    </Field>

    <Field>
      <FieldLabel htmlFor="password">Password</FieldLabel>
      <Input id="password" name="password" type="password" required />
    </Field>
  </>
)}
              {role === "doctor" && (
  <>
    <Field>
      <FieldLabel htmlFor="doctorid">Doctor ID</FieldLabel>
      <Input id="doctorid" name="doctorid" required />
    </Field>

    <Field>
      <FieldLabel htmlFor="email">Email</FieldLabel>
      <Input id="email" name="email" type="email" required />
    </Field>

    <Field>
      <FieldLabel htmlFor="password">Password</FieldLabel>
      <Input id="password" name="password" type="password" required />
    </Field>
  </>
)}
 {role === "admin" && (
  <>
    

    <Field>
      <FieldLabel htmlFor="adminemail">Admin Email</FieldLabel>
      <Input id="adminemail" name="email" type="email" required />
    </Field>

    <Field>
      <FieldLabel htmlFor="password">Password</FieldLabel>
      <Input id="password" name="password" type="password" required />
    </Field>
  </>
)}
                {errorMessage && (
                  <p role="alert" className="text-sm text-red-500">
                    {errorMessage}
                  </p>
                )}
                <Button type="submit" disabled={isLoading || isGoogleLoading}>
                  {isLoading ? "Logging in..." : "Login"}
                </Button>
                <Button
                  variant="outline"
                  type="button"
                  disabled={isLoading || isGoogleLoading}
                  onClick={() => void handleGoogleSignIn()}
                >
                  {isGoogleLoading ? "Redirecting..." : "Login with Google"}
                </Button>
                <FieldDescription className="text-center">
                  Don&apos;t have an account? <Link href="/signup">Sign up</Link>
                </FieldDescription>
              
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
   
  )
}
