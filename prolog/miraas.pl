% Miraas AI - SWI-Prolog mirror of the validated Hanafi subset (v1).
% The Python engine (miraas/engine.py) is authoritative for arithmetic;
% this file demonstrates the same knowledge as Horn clauses for the KRR
% course: facts, predicates, forward/backward chaining queries.
% NOTE: not executed on the build VM (SWI-Prolog not installed there);
% syntax follows standard SWI-Prolog. Verify with: swipl -s miraas.pl
%
% Example facts (edit for a case):
%   husband(1). wives(0). father(1). mother(1).
%   sons(0). daughters(1). full_brothers(0). full_sisters(0).
%   maternal_brothers(0). maternal_sisters(0).
% Queries:
%   ?- fixed_share(husband, S).      % backward chaining
%   ?- excluded(full_brother, Why).  % why excluded?
%   ?- eligible(X).                  % who qualifies?

:- dynamic husband/1, wives/1, father/1, mother/1, sons/1, daughters/1,
           full_brothers/1, full_sisters/1, maternal_brothers/1, maternal_sisters/1.

% Default demo case: husband + mother + father (al-Umariyyatayn)
husband(1). wives(0). father(1). mother(1).
sons(0). daughters(0). full_brothers(0). full_sisters(0).
maternal_brothers(0). maternal_sisters(0).

has_child :- sons(S), S > 0.
has_child :- daughters(D), D > 0.
siblings_total(N) :- full_brothers(A), full_sisters(B),
                     maternal_brothers(C), maternal_sisters(D),
                     N is A + B + C + D.

% --- Exclusion (hajb): non-monotonic, nearer heir blocks farther ---
excluded(full_brother, 'Excluded by a son (Quran 4:176)') :- sons(S), S > 0, full_brothers(B), B > 0.
excluded(full_brother, 'Excluded by the father (Quran 4:176)') :- father(1), full_brothers(B), B > 0.
excluded(full_sister, 'Excluded by a son (Quran 4:176)') :- sons(S), S > 0, full_sisters(B), B > 0.
excluded(full_sister, 'Excluded by the father (Quran 4:176)') :- father(1), full_sisters(B), B > 0.
excluded(maternal_sibling, 'Excluded by a child (Quran 4:12)') :- has_child.
excluded(maternal_sibling, 'Excluded by the father (Quran 4:12)') :- father(1).

eligible(husband) :- husband(1).
eligible(wives) :- wives(W), W > 0.
eligible(father) :- father(1).
eligible(mother) :- mother(1).
eligible(sons) :- sons(S), S > 0.
eligible(daughters) :- daughters(D), D > 0.
eligible(full_brothers) :- full_brothers(B), B > 0, \+ excluded(full_brother, _).
eligible(full_sisters) :- full_sisters(B), B > 0, \+ excluded(full_sister, _).
eligible(maternal_siblings) :- siblings_total(_),
    (maternal_brothers(B), B > 0 ; maternal_sisters(S), S > 0),
    \+ excluded(maternal_sibling, _).

% --- Fixed shares as exact rationals (numerator/denominator) ---
fixed_share(husband, 1/4) :- husband(1), has_child.
fixed_share(husband, 1/2) :- husband(1), \+ has_child.
fixed_share(wives, 1/8) :- wives(W), W > 0, has_child.
fixed_share(wives, 1/4) :- wives(W), W > 0, \+ has_child.
fixed_share(mother, 1/6) :- mother(1), has_child.
fixed_share(mother, 1/6) :- mother(1), siblings_total(N), N >= 2.
fixed_share(daughters, 1/2) :- daughters(1), sons(0).
fixed_share(daughters, 2/3) :- daughters(D), D >= 2, sons(0).
fixed_share(father, 1/6) :- father(1), has_child.
fixed_share(full_sisters, 1/2) :- full_sisters(1), full_brothers(0),
    sons(0), father(0), daughters(0).
fixed_share(full_sisters, 2/3) :- full_sisters(S), S >= 2, full_brothers(0),
    sons(0), father(0), daughters(0).

% Residuary priority (asabah): sons > father > full brothers >
% full sisters with daughters. (Bukhari 6732; Muslim 1615)
residuary(sons) :- sons(S), S > 0.
residuary(father) :- sons(0), father(1).
residuary(full_brothers) :- sons(0), father(0), full_brothers(B), B > 0.
residuary(full_sisters_with_daughters) :- sons(0), father(0),
    full_brothers(0), full_sisters(S), S > 0, daughters(D), D > 0.

reference(husband, 'Quran 4:12').
reference(wives, 'Quran 4:12').
reference(mother, 'Quran 4:11').
reference(father, 'Quran 4:11').
reference(daughters, 'Quran 4:11').
reference(full_sisters, 'Quran 4:176').
reference(maternal_siblings, 'Quran 4:12').
reference(residuary, 'Sahih al-Bukhari 6732; Sahih Muslim 1615').
