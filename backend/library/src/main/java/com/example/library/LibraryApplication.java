package com.example.library;

import jakarta.persistence.*;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.http.ResponseEntity;
import java.util.*;
import java.time.LocalDateTime;

@SpringBootApplication
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class LibraryApplication {

    public static void main(String[] args) {
        SpringApplication.run(LibraryApplication.class, args);
    }

    private final BookRepository bookRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public LibraryApplication(BookRepository b, TransactionRepository t, UserRepository u) {
        this.bookRepository = b;
        this.transactionRepository = t;
        this.userRepository = u;
    }

    // --- ANALYTICS ---
    @GetMapping("/stats")
    public Map<String, Object> getStats() {
        List<Book> books = bookRepository.findAll();
        Map<String, Object> stats = new HashMap<>();
        stats.put("total", books.size());
        stats.put("borrowed", books.stream().filter(b -> "BORROWED".equals(b.getStatus())).count());
        stats.put("available", books.stream().filter(b -> "AVAILABLE".equals(b.getStatus()) || b.getStatus() == null).count());
        stats.put("transactions", transactionRepository.count());
        return stats;
    }

    @GetMapping("/transactions")
    public List<Transaction> getTransactions() {
        List<Transaction> all = transactionRepository.findAll();
        Collections.reverse(all);
        return all.stream().limit(10).toList();
    }

    // --- AUTHENTICATION (Real DB) ---
    
    // 1. REGISTER
    @PostMapping("/auth/register")
    public ResponseEntity<?> register(@RequestBody User user) {
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            return ResponseEntity.badRequest().body("Username already exists");
        }
        // Default role if not provided
        if (user.getRole() == null) user.setRole("USER");
        userRepository.save(user);
        return ResponseEntity.ok("User registered successfully");
    }

    // 2. LOGIN
    @PostMapping("/auth/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> creds) {
        String u = creds.get("username");
        String p = creds.get("password");

        Optional<User> userOpt = userRepository.findByUsername(u);
        
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            if (user.getPassword().equals(p)) {
                Map<String, String> res = new HashMap<>();
                res.put("token", "dummy-token-" + user.getId());
                res.put("role", user.getRole());
                res.put("username", user.getUsername());
                return ResponseEntity.ok(res);
            }
        }
        return ResponseEntity.status(401).body("Invalid Credentials");
    }

    // --- BOOKS CRUD ---
    @GetMapping("/books")
    public List<Book> getAll() { return bookRepository.findAll(); }

    @PostMapping("/books")
    public Book add(@RequestBody Book book) {
        if (book.getStatus() == null) book.setStatus("AVAILABLE");
        logTransaction("Added: " + book.getTitle());
        return bookRepository.save(book);
    }

    @DeleteMapping("/books/{id}")
    public void delete(@PathVariable Long id) { 
        bookRepository.findById(id).ifPresent(b -> logTransaction("Deleted: " + b.getTitle()));
        bookRepository.deleteById(id); 
    }

    @PutMapping("/books/{id}/toggle")
    public Book toggle(@PathVariable Long id) {
        Book book = bookRepository.findById(id).orElseThrow();
        String newStatus = "AVAILABLE".equals(book.getStatus()) ? "BORROWED" : "AVAILABLE";
        book.setStatus(newStatus);
        logTransaction("Book " + (newStatus.equals("BORROWED") ? "Issued" : "Returned") + ": " + book.getTitle());
        return bookRepository.save(book);
    }

    private void logTransaction(String action) {
        Transaction t = new Transaction();
        t.setAction(action);
        t.setTimestamp(LocalDateTime.now().toString());
        transactionRepository.save(t);
    }

    // --- CORS ---
    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/**").allowedOrigins("http://localhost:5173").allowedMethods("*");
            }
        };
    }
}

// --- REPOSITORIES ---
interface BookRepository extends JpaRepository<Book, Long> { }
interface TransactionRepository extends JpaRepository<Transaction, Long> { }
interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
}

// --- ENTITIES ---
@Entity @Table(name = "users")
class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String username;
    private String password;
    private String role; // ADMIN or USER

    public Long getId() { return id; } public void setId(Long id) { this.id = id; }
    public String getUsername() { return username; } public void setUsername(String u) { this.username = u; }
    public String getPassword() { return password; } public void setPassword(String p) { this.password = p; }
    public String getRole() { return role; } public void setRole(String r) { this.role = r; }
}

@Entity @Table(name = "books")
class Book {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String title;
    private String author;
    private String category;
    private String status;
    // Getters/Setters
    public Long getId() { return id; } public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; } public void setTitle(String t) { this.title = t; }
    public String getAuthor() { return author; } public void setAuthor(String a) { this.author = a; }
    public String getCategory() { return category; } public void setCategory(String c) { this.category = c; }
    public String getStatus() { return status; } public void setStatus(String s) { this.status = s; }
}

@Entity @Table(name = "transactions")
class Transaction {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String action;
    private String timestamp;
    // Getters/Setters
    public Long getId() { return id; } public void setId(Long id) { this.id = id; }
    public String getAction() { return action; } public void setAction(String a) { this.action = a; }
    public String getTimestamp() { return timestamp; } public void setTimestamp(String t) { this.timestamp = t; }
}