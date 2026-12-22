"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"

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
import { RadioGroupItem } from "./ui/radio-group"
import { Label } from "./ui/label"
import { RadioGroup } from '@/components/ui/radio-group';



export function SignupForm({ ...props }: React.ComponentProps<typeof Card>) {
  const router = useRouter()
  const [role, setRole] = useState("patient")
  const [errorMessage, setErrorMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)

  const handleGoogleSignUp = async () => {
    setErrorMessage("")
    setIsGoogleLoading(true)
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      })
    } catch {
      setErrorMessage("Google sign-up failed. Please try again.")
      setIsGoogleLoading(false)
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage("")

    const formdata = new FormData(event.currentTarget)

    const name = (formdata.get("name") as string | null)?.trim() || ""
    const email = (formdata.get("email") as string | null)?.trim() || ""
    const password = formdata.get("password") as string
    const confirmPassword = formdata.get("confirm-password") as string
    const doctorId = (formdata.get("doctorid") as string | null)?.trim() || ""
    const imageFile = formdata.get("image") as File | null

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match")
      return
    }

    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters long")
      return
    }

    if (!/[A-Z]/.test(password)) {
      setErrorMessage("Password must contain at least one uppercase letter")
      return
    }

    if (!/[a-z]/.test(password)) {
      setErrorMessage("Password must contain at least one lowercase letter")
      return
    }

    if (role === "doctor" && !doctorId) {
      setErrorMessage("Doctor ID is required")
      return
    }

    setIsLoading(true)

    try {
      let imageUrl: string | undefined

      if (imageFile && imageFile.size > 0) {
        const uploadFormData = new FormData()
        uploadFormData.append("image", imageFile)

        const uploadResponse = await fetch("/api/v1/upload", {
          method: "POST",
          body: uploadFormData,
        }).catch(() => null)

        if (!uploadResponse) {
          setErrorMessage(
            "Unable to reach the image upload service. Please try again."
          )
          return
        }

        const uploadResult = await uploadResponse.json().catch(() => null)

        if (
          !uploadResponse.ok ||
          !uploadResult?.success ||
          !uploadResult?.data?.url
        ) {
          setErrorMessage(
            uploadResult?.message || "Failed to upload profile picture"
          )
          return
        }

        imageUrl = uploadResult.data.url
      }

      if (role === "doctor") {
        const doctorResponse = await fetch("/api/doctor/signup", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            email,
            password,
            doctorId,
            ...(imageUrl ? { image: imageUrl } : {}),
          }),
        })

        const doctorResult = (await doctorResponse.json().catch(() => null)) as {
          error?: string
          message?: string
        } | null

        if (!doctorResponse.ok) {
          setErrorMessage(
            doctorResult?.error ||
              doctorResult?.message ||
              "Doctor verification failed"
          )
          return
        }

        authClient.$store.notify("$sessionSignal")
        router.push("/")
        router.refresh()
        return
      }

      const { data, error } = await authClient.signUp.email({
        name,
        email,
        password,
        ...(imageUrl ? { image: imageUrl } : {}),
      })

      if (error) {
        setErrorMessage(error.message || "Signup failed")
        return
      }

      console.log("Signup successful:", data)

      router.push("/")
      router.refresh()
    } catch (error) {
      console.error("Signup error:", error)
      setErrorMessage("Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }
  return (
    <Card {...props}>
      <CardHeader>
        <CardTitle>Create an account</CardTitle>
        <CardDescription>
          Enter your information below to create your account
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
              <RadioGroup
  value={role}
  onValueChange={(value) => {
    setRole(value)
    setErrorMessage("")
  }}
  className="flex gap-4"
>
  
  <div className="flex items-center gap-3">
    <RadioGroupItem value="patient" id="patient" />
     <Label htmlFor="patient">Patient</Label>
    
    <RadioGroupItem value="doctor" id="doctor" />
     <Label htmlFor="doctor">Doctor</Label>
     
    
  </div>
</RadioGroup>
 {role === "patient" && (
  <>
  
  
            <Field>
              <FieldLabel htmlFor="name">Full Name</FieldLabel>
              <Input
                id="name"
                name="name"
                type="text"
                placeholder="John Doe"
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="m@example.com"
                required
              />
              <FieldDescription>
                We will use this to contact you. We will not share your email
                with anyone else.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input
                id="password"
                name="password"
                type="password"
                minLength={6}
                required
              />
              <FieldDescription>
                Must be at least 6 characters with at least one uppercase and one lowercase letter.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="confirm-password">
                Confirm Password
              </FieldLabel>
              <Input
                id="confirm-password"
                name="confirm-password"
                type="password"
                required
              />
              <FieldDescription>
                Please confirm your password.
              </FieldDescription>
            </Field>
 
 
   <Field>
  <FieldLabel htmlFor="image">Profile Picture</FieldLabel>
  <Input
    id="image"
    name="image"
    type="file"
    accept="image/*"
  />
</Field>
 
    </>
)}
 {role === "doctor" && (
  <>
  

   
  
            <Field>
              <FieldLabel htmlFor="name">Full Name</FieldLabel>
              <Input
                id="name"
                name="name"
                type="text"
                placeholder="John Doe"
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="m@example.com"
                required
              />
              <FieldDescription>
                We will use this to contact you. We will not share your email
                with anyone else.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input
                id="password"
                name="password"
                type="password"
                minLength={6}
                required
              />
              <FieldDescription>
                Must be at least 6 characters with at least one uppercase and one lowercase letter.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="confirm-password">
                Confirm Password
              </FieldLabel>
              <Input
                id="confirm-password"
                name="confirm-password"
                type="password"
                required
              />
              <FieldDescription>
                Please confirm your password.
              </FieldDescription>
            </Field>
  <Field>
      <FieldLabel htmlFor="doctorid">Doctor ID</FieldLabel>
      <Input id="doctorid" name="doctorid" required />
    </Field>
  <Field>
      
      <FieldLabel htmlFor="specialization">Specialization</FieldLabel>
      <Input id="specialization" name="specialization" required />
    </Field>
    <Field>
  <FieldLabel htmlFor="image">Profile Picture</FieldLabel>
  <Input
    id="image"
    name="image"
    type="file"
    accept="image/*"
  />
</Field>
 
    </>
)}

            {errorMessage && (
              <p role="alert" className="text-sm text-red-500">
                {errorMessage}
              </p>
            )}

            <Field>
              <Button type="submit" disabled={isLoading || isGoogleLoading}>
                {isLoading ? "Creating Account..." : "Create Account"}
              </Button>

              <Button
                variant="outline"
                type="button"
                disabled={isLoading || isGoogleLoading}
                onClick={() => void handleGoogleSignUp()}
              >
                {isGoogleLoading ? "Redirecting..." : "Sign up with Google"}
              </Button>

              <FieldDescription className="px-6 text-center">
                Already have an account?{" "}
                <Link href="/signin" className="underline">
                  Sign in
                </Link>
              </FieldDescription>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}