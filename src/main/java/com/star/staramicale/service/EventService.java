package com.star.staramicale.service;

import com.star.staramicale.dto.EventRequest;
import com.star.staramicale.dto.EventResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface EventService {

    EventResponse createEvent(EventRequest request, MultipartFile[] images, String authorizationHeader);

    List<EventResponse> getAllEvents();

    EventResponse getEventById(Long id);

    EventResponse updateEvent(Long id, EventRequest request, MultipartFile[] images);

    void deleteEvent(Long id);

    void registerToEvent(Long id, String authorizationHeader);
}

