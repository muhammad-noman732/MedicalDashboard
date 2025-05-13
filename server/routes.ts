import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import {
  insertUserSchema,
  insertPatientSchema,
  insertDoctorSchema,
  insertAppointmentSchema,
  insertReviewSchema,
  insertAvailabilitySchema
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // API Routes - all prefixed with /api
  
  // User routes
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const userInput = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userInput.email);
      if (existingUser) {
        return res.status(400).json({ message: "User with this email already exists" });
      }
      
      // Create user
      const newUser = await storage.createUser(userInput);
      
      // If user is a patient, create patient record
      if (userInput.role === "patient") {
        await storage.createPatient({ userId: newUser.id });
      }
      
      res.status(201).json({ 
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data", errors: error.errors });
      }
      res.status(500).json({ message: "Error creating user" });
    }
  });
  
  app.get("/api/users/me", async (req: Request, res: Response) => {
    try {
      const uid = req.headers.authorization;
      if (!uid) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const user = await storage.getUserByUid(uid);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      });
    } catch (error) {
      res.status(500).json({ message: "Error fetching user" });
    }
  });
  
  // Doctor routes
  app.get("/api/doctors", async (req: Request, res: Response) => {
    try {
      const { status, specialtyId } = req.query;
      
      let doctors;
      if (specialtyId) {
        doctors = await storage.getDoctorsBySpecialty(Number(specialtyId));
      } else {
        doctors = await storage.getDoctors(status as string | undefined);
      }
      
      // Expand each doctor with user information
      const doctorsWithDetails = await Promise.all(
        doctors.map(async (doctor) => {
          const user = await storage.getUser(doctor.userId);
          const specialty = await storage.getSpecialty(doctor.specialtyId);
          
          return {
            ...doctor,
            name: user?.name,
            email: user?.email,
            specialty: specialty?.name
          };
        })
      );
      
      res.json(doctorsWithDetails);
    } catch (error) {
      res.status(500).json({ message: "Error fetching doctors" });
    }
  });
  
  app.get("/api/doctors/:id", async (req: Request, res: Response) => {
    try {
      const doctor = await storage.getDoctor(Number(req.params.id));
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }
      
      const user = await storage.getUser(doctor.userId);
      const specialty = await storage.getSpecialty(doctor.specialtyId);
      const availability = await storage.getAvailabilityByDoctor(doctor.id);
      const reviews = await storage.getReviewsByDoctor(doctor.id);
      
      res.json({
        ...doctor,
        name: user?.name,
        email: user?.email,
        specialty: specialty?.name,
        availability,
        reviews
      });
    } catch (error) {
      res.status(500).json({ message: "Error fetching doctor" });
    }
  });
  
  app.post("/api/doctors", async (req: Request, res: Response) => {
    try {
      // Validate auth - only allow admins to create doctors
      const uid = req.headers.authorization;
      if (!uid) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const admin = await storage.getUserByUid(uid);
      if (!admin || admin.role !== "admin") {
        return res.status(403).json({ message: "Only admins can add doctors" });
      }
      
      // Validate doctor data
      const doctorInput = insertDoctorSchema.parse(req.body);
      
      // Ensure the userId exists and is a doctor role
      const user = await storage.getUser(doctorInput.userId);
      if (!user || user.role !== "doctor") {
        return res.status(400).json({ message: "Invalid user ID or user is not a doctor" });
      }
      
      // Ensure the specialtyId exists
      const specialty = await storage.getSpecialty(doctorInput.specialtyId);
      if (!specialty) {
        return res.status(400).json({ message: "Invalid specialty ID" });
      }
      
      // Create doctor
      const newDoctor = await storage.createDoctor(doctorInput);
      
      res.status(201).json(newDoctor);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data", errors: error.errors });
      }
      res.status(500).json({ message: "Error creating doctor" });
    }
  });
  
  app.patch("/api/doctors/:id", async (req: Request, res: Response) => {
    try {
      // Validate auth - only allow admins to update doctors
      const uid = req.headers.authorization;
      if (!uid) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const admin = await storage.getUserByUid(uid);
      if (!admin || admin.role !== "admin") {
        return res.status(403).json({ message: "Only admins can update doctors" });
      }
      
      const doctorId = Number(req.params.id);
      const doctor = await storage.getDoctor(doctorId);
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }
      
      // Update doctor
      const updatedDoctor = await storage.updateDoctor(doctorId, req.body);
      res.json(updatedDoctor);
    } catch (error) {
      res.status(500).json({ message: "Error updating doctor" });
    }
  });
  
  // Specialty routes
  app.get("/api/specialties", async (_req: Request, res: Response) => {
    try {
      const specialties = await storage.getSpecialties();
      res.json(specialties);
    } catch (error) {
      res.status(500).json({ message: "Error fetching specialties" });
    }
  });
  
  // Appointment routes
  app.get("/api/appointments", async (req: Request, res: Response) => {
    try {
      const { doctorId, patientId } = req.query;
      
      let appointments = [];
      if (doctorId) {
        appointments = await storage.getAppointmentsByDoctor(Number(doctorId));
      } else if (patientId) {
        appointments = await storage.getAppointmentsByPatient(Number(patientId));
      } else {
        return res.status(400).json({ message: "Missing required query parameter" });
      }
      
      // Expand appointment data
      const appointmentsWithDetails = await Promise.all(
        appointments.map(async (appointment) => {
          const doctor = await storage.getDoctor(appointment.doctorId);
          const doctorUser = doctor ? await storage.getUser(doctor.userId) : null;
          
          const patient = await storage.getPatient(appointment.patientId);
          const patientUser = patient ? await storage.getUser(patient.userId) : null;
          
          return {
            ...appointment,
            doctor: {
              id: doctor?.id,
              name: doctorUser?.name
            },
            patient: {
              id: patient?.id,
              name: patientUser?.name
            }
          };
        })
      );
      
      res.json(appointmentsWithDetails);
    } catch (error) {
      res.status(500).json({ message: "Error fetching appointments" });
    }
  });
  
  app.post("/api/appointments", async (req: Request, res: Response) => {
    try {
      // Validate auth - patients can create appointments
      const uid = req.headers.authorization;
      if (!uid) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const user = await storage.getUserByUid(uid);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Only patients can create appointments
      if (user.role !== "patient") {
        return res.status(403).json({ message: "Only patients can create appointments" });
      }
      
      const appointmentInput = insertAppointmentSchema.parse(req.body);
      
      // Ensure doctor exists
      const doctor = await storage.getDoctor(appointmentInput.doctorId);
      if (!doctor) {
        return res.status(400).json({ message: "Doctor not found" });
      }
      
      // Ensure patient exists
      const patient = await storage.getPatient(appointmentInput.patientId);
      if (!patient) {
        return res.status(400).json({ message: "Patient not found" });
      }
      
      // Ensure patient is the current user
      const userPatient = await storage.getPatientByUserId(user.id);
      if (!userPatient || userPatient.id !== patient.id) {
        return res.status(403).json({ message: "Cannot book appointment for another patient" });
      }
      
      // Create appointment
      const newAppointment = await storage.createAppointment(appointmentInput);
      res.status(201).json(newAppointment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data", errors: error.errors });
      }
      res.status(500).json({ message: "Error creating appointment" });
    }
  });
  
  app.patch("/api/appointments/:id", async (req: Request, res: Response) => {
    try {
      // Validate auth
      const uid = req.headers.authorization;
      if (!uid) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const user = await storage.getUserByUid(uid);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const appointmentId = Number(req.params.id);
      const appointment = await storage.getAppointment(appointmentId);
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      
      // Check if user has permission to update the appointment
      if (user.role === "patient") {
        const patient = await storage.getPatientByUserId(user.id);
        if (!patient || patient.id !== appointment.patientId) {
          return res.status(403).json({ message: "Cannot update another patient's appointment" });
        }
      } else if (user.role === "doctor") {
        const doctor = await storage.getDoctorByUserId(user.id);
        if (!doctor || doctor.id !== appointment.doctorId) {
          return res.status(403).json({ message: "Cannot update another doctor's appointment" });
        }
      } else if (user.role !== "admin") {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      
      // Update appointment
      const updatedAppointment = await storage.updateAppointment(appointmentId, req.body);
      res.json(updatedAppointment);
    } catch (error) {
      res.status(500).json({ message: "Error updating appointment" });
    }
  });
  
  // Availability routes
  app.get("/api/doctors/:id/availability", async (req: Request, res: Response) => {
    try {
      const doctorId = Number(req.params.id);
      const doctor = await storage.getDoctor(doctorId);
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }
      
      const availability = await storage.getAvailabilityByDoctor(doctorId);
      res.json(availability);
    } catch (error) {
      res.status(500).json({ message: "Error fetching availability" });
    }
  });
  
  app.post("/api/doctors/:id/availability", async (req: Request, res: Response) => {
    try {
      // Validate auth - only doctors can set their availability
      const uid = req.headers.authorization;
      if (!uid) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const user = await storage.getUserByUid(uid);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const doctorId = Number(req.params.id);
      const doctor = await storage.getDoctor(doctorId);
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }
      
      // Check if user is the doctor or an admin
      if (user.role === "doctor") {
        const userDoctor = await storage.getDoctorByUserId(user.id);
        if (!userDoctor || userDoctor.id !== doctorId) {
          return res.status(403).json({ message: "Cannot set availability for another doctor" });
        }
      } else if (user.role !== "admin") {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      
      const availabilityInput = insertAvailabilitySchema.parse({
        ...req.body,
        doctorId
      });
      
      // Create availability
      const newAvailability = await storage.createAvailability(availabilityInput);
      res.status(201).json(newAvailability);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data", errors: error.errors });
      }
      res.status(500).json({ message: "Error creating availability" });
    }
  });
  
  // Review routes
  app.get("/api/doctors/:id/reviews", async (req: Request, res: Response) => {
    try {
      const doctorId = Number(req.params.id);
      const doctor = await storage.getDoctor(doctorId);
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }
      
      const reviews = await storage.getReviewsByDoctor(doctorId);
      
      // Expand with patient info
      const reviewsWithPatient = await Promise.all(
        reviews.map(async (review) => {
          const patient = await storage.getPatient(review.patientId);
          const patientUser = patient ? await storage.getUser(patient.userId) : null;
          
          return {
            ...review,
            patient: {
              id: patient?.id,
              name: patientUser?.name
            }
          };
        })
      );
      
      res.json(reviewsWithPatient);
    } catch (error) {
      res.status(500).json({ message: "Error fetching reviews" });
    }
  });
  
  app.post("/api/doctors/:id/reviews", async (req: Request, res: Response) => {
    try {
      // Validate auth - only patients can create reviews
      const uid = req.headers.authorization;
      if (!uid) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const user = await storage.getUserByUid(uid);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Only patients can create reviews
      if (user.role !== "patient") {
        return res.status(403).json({ message: "Only patients can create reviews" });
      }
      
      const doctorId = Number(req.params.id);
      const doctor = await storage.getDoctor(doctorId);
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }
      
      const patient = await storage.getPatientByUserId(user.id);
      if (!patient) {
        return res.status(400).json({ message: "Patient record not found" });
      }
      
      const reviewInput = insertReviewSchema.parse({
        ...req.body,
        doctorId,
        patientId: patient.id
      });
      
      // Create review
      const newReview = await storage.createReview(reviewInput);
      res.status(201).json(newReview);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data", errors: error.errors });
      }
      res.status(500).json({ message: "Error creating review" });
    }
  });
  
  // Statistics routes (for admin dashboard)
  app.get("/api/stats", async (req: Request, res: Response) => {
    try {
      // Validate auth - only admins can access stats
      const uid = req.headers.authorization;
      if (!uid) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const admin = await storage.getUserByUid(uid);
      if (!admin || admin.role !== "admin") {
        return res.status(403).json({ message: "Only admins can access stats" });
      }
      
      const doctors = await storage.getDoctors();
      const pendingDoctors = doctors.filter(doctor => doctor.status === "pending");
      
      // Count patients
      const patients = [];
      for (const user of Array.from(await storage.getUserByEmail("") || [])) {
        if (user.role === "patient") {
          const patient = await storage.getPatientByUserId(user.id);
          if (patient) {
            patients.push(patient);
          }
        }
      }
      
      // Count appointments
      const appointments = [];
      for (const doctor of doctors) {
        const doctorAppointments = await storage.getAppointmentsByDoctor(doctor.id);
        appointments.push(...doctorAppointments);
      }
      
      res.json({
        totalDoctors: doctors.length,
        totalPatients: patients.length,
        totalAppointments: appointments.length,
        pendingDoctors: pendingDoctors.length
      });
    } catch (error) {
      res.status(500).json({ message: "Error fetching statistics" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
