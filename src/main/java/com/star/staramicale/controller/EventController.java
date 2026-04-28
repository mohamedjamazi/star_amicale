package com.star.staramicale.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.star.staramicale.dto.EventRequest;
import com.star.staramicale.dto.EventResponse;
import com.star.staramicale.entity.Event;
import com.star.staramicale.exception.ResourceNotFoundException;
import com.star.staramicale.repository.EventRepository;
import com.star.staramicale.service.AccessControlService;
import com.star.staramicale.service.EventService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;

@RestController
@RequestMapping("/api/events")
@CrossOrigin("*")
public class EventController {

    private final EventService eventService;
    private final EventRepository eventRepository;
    private final ObjectMapper objectMapper;
    private final AccessControlService accessControlService;

    public EventController(
            EventService eventService,
            EventRepository eventRepository,
            ObjectMapper objectMapper,
            AccessControlService accessControlService
    ) {
        this.eventService = eventService;
        this.eventRepository = eventRepository;
        this.objectMapper = objectMapper;
        this.accessControlService = accessControlService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<EventResponse> createEvent(
            @RequestPart("event") String eventJson,
            @RequestPart(value = "images", required = false) MultipartFile[] images,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestHeader("Authorization") String authorizationHeader) throws IOException {

        accessControlService.requireEventManagement(authorizationHeader);
        EventRequest request = objectMapper.readValue(eventJson, EventRequest.class);
        EventResponse response = eventService.createEvent(request, mergeImages(images, image), authorizationHeader);
        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<List<EventResponse>> getAllEvents() {
        return ResponseEntity.ok(eventService.getAllEvents());
    }

    @GetMapping("/{id}")
    public ResponseEntity<EventResponse> getEventById(@PathVariable Long id) {
        return ResponseEntity.ok(eventService.getEventById(id));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<EventResponse> updateEvent(
            @PathVariable Long id,
            @RequestPart("event") String eventJson,
            @RequestPart(value = "images", required = false) MultipartFile[] images,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestHeader("Authorization") String authorizationHeader) throws IOException {

        accessControlService.requireEventManagement(authorizationHeader);
        EventRequest request = objectMapper.readValue(eventJson, EventRequest.class);
        EventResponse response = eventService.updateEvent(id, request, mergeImages(images, image));
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteEvent(
            @PathVariable Long id,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        accessControlService.requireEventManagement(authorizationHeader);
        eventService.deleteEvent(id);
        return ResponseEntity.ok("Evenement supprime avec succes");
    }

    @PostMapping("/{id}/register")
    public ResponseEntity<String> registerToEvent(
            @PathVariable Long id,
            @RequestHeader("Authorization") String authorizationHeader
    ) {
        eventService.registerToEvent(id, authorizationHeader);
        return ResponseEntity.ok("Inscription effectuee avec succes");
    }

    @GetMapping("/{id}/images/{index}")
    public ResponseEntity<byte[]> getEventImageByIndex(@PathVariable Long id, @PathVariable int index) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Image introuvable pour l'evenement : " + id));

        List<byte[]> images = decodeImages(event);
        List<String> contentTypes = decodeContentTypes(event);

        if (images.isEmpty()) {
            throw new ResourceNotFoundException("Aucune image trouvee pour cet evenement");
        }

        if (index < 0 || index >= images.size()) {
            throw new ResourceNotFoundException("Image introuvable pour l'evenement : " + id + ", index : " + index);
        }

        String contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
        if (index < contentTypes.size() && contentTypes.get(index) != null && !contentTypes.get(index).isBlank()) {
            contentType = contentTypes.get(index);
        }

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, contentType)
                .body(images.get(index));
    }

    private MultipartFile[] mergeImages(MultipartFile[] images, MultipartFile image) {
        List<MultipartFile> merged = new ArrayList<>();

        if (images != null) {
            for (MultipartFile current : images) {
                if (current != null && !current.isEmpty()) {
                    merged.add(current);
                }
            }
        }

        if (image != null && !image.isEmpty()) {
            merged.add(image);
        }

        return merged.toArray(new MultipartFile[0]);
    }

    private List<byte[]> decodeImages(Event event) {
        List<byte[]> images = new ArrayList<>();

        if (event.getImagesData() != null && !event.getImagesData().isBlank()) {
            try {
                List<String> encodedImages = objectMapper.readValue(event.getImagesData(), new TypeReference<List<String>>() {});
                for (String encodedImage : encodedImages) {
                    images.add(Base64.getDecoder().decode(encodedImage));
                }
            } catch (IOException e) {
                throw new RuntimeException("Impossible de lire les images de l'evenement", e);
            }
        }

        if (images.isEmpty() && event.getImage() != null) {
            images.add(event.getImage());
        }

        return images;
    }

    private List<String> decodeContentTypes(Event event) {
        List<String> contentTypes = new ArrayList<>();

        if (event.getImagesContentTypes() != null && !event.getImagesContentTypes().isBlank()) {
            try {
                contentTypes = objectMapper.readValue(event.getImagesContentTypes(), new TypeReference<List<String>>() {});
            } catch (IOException e) {
                throw new RuntimeException("Impossible de lire les types des images de l'evenement", e);
            }
        }

        if (contentTypes.isEmpty() && event.getImageContentType() != null) {
            contentTypes.add(event.getImageContentType());
        }

        return contentTypes;
    }
}

