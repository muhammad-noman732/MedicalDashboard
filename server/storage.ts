import {
  users, patients, doctors, specialties, appointments, availability, reviews,
  type User, type InsertUser,
  type Patient, type InsertPatient,
  type Doctor, type InsertDoctor,
  type Specialty, type InsertSpecialty,
  type Appointment, type InsertAppointment,
  type Availability, type InsertAvailability,
  type Review, type InsertReview
} from "@shared/schema";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUid(uid: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Patient operations
  getPatient(id: number): Promise<Patient | undefined>;
  getPatientByUserId(userId: number): Promise<Patient | undefined>;
  createPatient(patient: InsertPatient): Promise<Patient>;
  updatePatient(id: number, patient: Partial<InsertPatient>): Promise<Patient | undefined>;
  
  // Doctor operations
  getDoctor(id: number): Promise<Doctor | undefined>;
  getDoctorByUserId(userId: number): Promise<Doctor | undefined>;
  getDoctors(status?: string): Promise<Doctor[]>;
  getDoctorsBySpecialty(specialtyId: number): Promise<Doctor[]>;
  createDoctor(doctor: InsertDoctor): Promise<Doctor>;
  updateDoctor(id: number, doctor: Partial<InsertDoctor>): Promise<Doctor | undefined>;
  
  // Specialty operations
  getSpecialty(id: number): Promise<Specialty | undefined>;
  getSpecialtyByName(name: string): Promise<Specialty | undefined>;
  getSpecialties(): Promise<Specialty[]>;
  createSpecialty(specialty: InsertSpecialty): Promise<Specialty>;
  
  // Appointment operations
  getAppointment(id: number): Promise<Appointment | undefined>;
  getAppointmentsByPatient(patientId: number): Promise<Appointment[]>;
  getAppointmentsByDoctor(doctorId: number): Promise<Appointment[]>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: number, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined>;
  
  // Availability operations
  getAvailability(id: number): Promise<Availability | undefined>;
  getAvailabilityByDoctor(doctorId: number): Promise<Availability[]>;
  createAvailability(availability: InsertAvailability): Promise<Availability>;
  updateAvailability(id: number, availability: Partial<InsertAvailability>): Promise<Availability | undefined>;
  
  // Review operations
  getReview(id: number): Promise<Review | undefined>;
  getReviewsByDoctor(doctorId: number): Promise<Review[]>;
  getReviewsByPatient(patientId: number): Promise<Review[]>;
  createReview(review: InsertReview): Promise<Review>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private patients: Map<number, Patient>;
  private doctors: Map<number, Doctor>;
  private specialties: Map<number, Specialty>;
  private appointments: Map<number, Appointment>;
  private availabilities: Map<number, Availability>;
  private reviews: Map<number, Review>;
  
  private userIdCounter: number;
  private patientIdCounter: number;
  private doctorIdCounter: number;
  private specialtyIdCounter: number;
  private appointmentIdCounter: number;
  private availabilityIdCounter: number;
  private reviewIdCounter: number;
  
  constructor() {
    this.users = new Map();
    this.patients = new Map();
    this.doctors = new Map();
    this.specialties = new Map();
    this.appointments = new Map();
    this.availabilities = new Map();
    this.reviews = new Map();
    
    this.userIdCounter = 1;
    this.patientIdCounter = 1;
    this.doctorIdCounter = 1;
    this.specialtyIdCounter = 1;
    this.appointmentIdCounter = 1;
    this.availabilityIdCounter = 1;
    this.reviewIdCounter = 1;
    
    // Initialize with some specialties
    this.initializeSpecialties();
  }

  private initializeSpecialties() {
    const specialties = [
      { name: "General Medicine" },
      { name: "Cardiology" },
      { name: "Dermatology" },
      { name: "Neurology" },
      { name: "Orthopedics" },
      { name: "Pediatrics" },
      { name: "Psychiatry" }
    ];
    
    specialties.forEach(specialty => {
      this.createSpecialty({ name: specialty.name });
    });
  }
  
  // User operations
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }
  
  async getUserByUid(uid: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.uid === uid);
  }
  
  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }
  
  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const now = new Date();
    const user: User = { 
      ...insertUser, 
      id, 
      createdAt: now, 
      updatedAt: now 
    };
    this.users.set(id, user);
    return user;
  }
  
  // Patient operations
  async getPatient(id: number): Promise<Patient | undefined> {
    return this.patients.get(id);
  }
  
  async getPatientByUserId(userId: number): Promise<Patient | undefined> {
    return Array.from(this.patients.values()).find(patient => patient.userId === userId);
  }
  
  async createPatient(insertPatient: InsertPatient): Promise<Patient> {
    const id = this.patientIdCounter++;
    const patient: Patient = { ...insertPatient, id };
    this.patients.set(id, patient);
    return patient;
  }
  
  async updatePatient(id: number, patientData: Partial<InsertPatient>): Promise<Patient | undefined> {
    const patient = this.patients.get(id);
    if (!patient) return undefined;
    
    const updatedPatient: Patient = { ...patient, ...patientData };
    this.patients.set(id, updatedPatient);
    return updatedPatient;
  }
  
  // Doctor operations
  async getDoctor(id: number): Promise<Doctor | undefined> {
    return this.doctors.get(id);
  }
  
  async getDoctorByUserId(userId: number): Promise<Doctor | undefined> {
    return Array.from(this.doctors.values()).find(doctor => doctor.userId === userId);
  }
  
  async getDoctors(status?: string): Promise<Doctor[]> {
    const allDoctors = Array.from(this.doctors.values());
    if (status) {
      return allDoctors.filter(doctor => doctor.status === status);
    }
    return allDoctors;
  }
  
  async getDoctorsBySpecialty(specialtyId: number): Promise<Doctor[]> {
    return Array.from(this.doctors.values()).filter(doctor => doctor.specialtyId === specialtyId);
  }
  
  async createDoctor(insertDoctor: InsertDoctor): Promise<Doctor> {
    const id = this.doctorIdCounter++;
    const doctor: Doctor = { ...insertDoctor, id, rating: 0 };
    this.doctors.set(id, doctor);
    return doctor;
  }
  
  async updateDoctor(id: number, doctorData: Partial<InsertDoctor>): Promise<Doctor | undefined> {
    const doctor = this.doctors.get(id);
    if (!doctor) return undefined;
    
    const updatedDoctor: Doctor = { ...doctor, ...doctorData };
    this.doctors.set(id, updatedDoctor);
    return updatedDoctor;
  }
  
  // Specialty operations
  async getSpecialty(id: number): Promise<Specialty | undefined> {
    return this.specialties.get(id);
  }
  
  async getSpecialtyByName(name: string): Promise<Specialty | undefined> {
    return Array.from(this.specialties.values()).find(specialty => 
      specialty.name.toLowerCase() === name.toLowerCase()
    );
  }
  
  async getSpecialties(): Promise<Specialty[]> {
    return Array.from(this.specialties.values());
  }
  
  async createSpecialty(insertSpecialty: InsertSpecialty): Promise<Specialty> {
    const id = this.specialtyIdCounter++;
    const specialty: Specialty = { ...insertSpecialty, id };
    this.specialties.set(id, specialty);
    return specialty;
  }
  
  // Appointment operations
  async getAppointment(id: number): Promise<Appointment | undefined> {
    return this.appointments.get(id);
  }
  
  async getAppointmentsByPatient(patientId: number): Promise<Appointment[]> {
    return Array.from(this.appointments.values()).filter(
      appointment => appointment.patientId === patientId
    );
  }
  
  async getAppointmentsByDoctor(doctorId: number): Promise<Appointment[]> {
    return Array.from(this.appointments.values()).filter(
      appointment => appointment.doctorId === doctorId
    );
  }
  
  async createAppointment(insertAppointment: InsertAppointment): Promise<Appointment> {
    const id = this.appointmentIdCounter++;
    const now = new Date();
    const appointment: Appointment = { 
      ...insertAppointment, 
      id, 
      createdAt: now, 
      updatedAt: now 
    };
    this.appointments.set(id, appointment);
    return appointment;
  }
  
  async updateAppointment(id: number, appointmentData: Partial<InsertAppointment>): Promise<Appointment | undefined> {
    const appointment = this.appointments.get(id);
    if (!appointment) return undefined;
    
    const updatedAppointment: Appointment = { 
      ...appointment, 
      ...appointmentData, 
      updatedAt: new Date() 
    };
    this.appointments.set(id, updatedAppointment);
    return updatedAppointment;
  }
  
  // Availability operations
  async getAvailability(id: number): Promise<Availability | undefined> {
    return this.availabilities.get(id);
  }
  
  async getAvailabilityByDoctor(doctorId: number): Promise<Availability[]> {
    return Array.from(this.availabilities.values()).filter(
      availability => availability.doctorId === doctorId
    );
  }
  
  async createAvailability(insertAvailability: InsertAvailability): Promise<Availability> {
    const id = this.availabilityIdCounter++;
    const availability: Availability = { ...insertAvailability, id };
    this.availabilities.set(id, availability);
    return availability;
  }
  
  async updateAvailability(id: number, availabilityData: Partial<InsertAvailability>): Promise<Availability | undefined> {
    const availability = this.availabilities.get(id);
    if (!availability) return undefined;
    
    const updatedAvailability: Availability = { ...availability, ...availabilityData };
    this.availabilities.set(id, updatedAvailability);
    return updatedAvailability;
  }
  
  // Review operations
  async getReview(id: number): Promise<Review | undefined> {
    return this.reviews.get(id);
  }
  
  async getReviewsByDoctor(doctorId: number): Promise<Review[]> {
    return Array.from(this.reviews.values()).filter(
      review => review.doctorId === doctorId
    );
  }
  
  async getReviewsByPatient(patientId: number): Promise<Review[]> {
    return Array.from(this.reviews.values()).filter(
      review => review.patientId === patientId
    );
  }
  
  async createReview(insertReview: InsertReview): Promise<Review> {
    const id = this.reviewIdCounter++;
    const now = new Date();
    const review: Review = { 
      ...insertReview, 
      id, 
      createdAt: now 
    };
    this.reviews.set(id, review);
    
    // Update doctor rating
    const doctorReviews = await this.getReviewsByDoctor(insertReview.doctorId);
    const doctor = await this.getDoctor(insertReview.doctorId);
    
    if (doctor) {
      const totalRating = doctorReviews.reduce((sum, review) => sum + review.rating, 0);
      const averageRating = Math.round(totalRating / doctorReviews.length);
      
      await this.updateDoctor(doctor.id, { rating: averageRating });
    }
    
    return review;
  }
}

export const storage = new MemStorage();
