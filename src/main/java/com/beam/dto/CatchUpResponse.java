package com.beam.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CatchUpResponse {
    private Long roomId;
    private int analyzedMessageCount;
    private List<String> summaries;
    private List<String> actionItems;
    private List<String> keyDecisions;
    private List<String> keyParticipants;
    private String generatedAt;
}
